import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { storage } from '../firebase';

export interface UploadProgressInfo {
  stage: 'compressing' | 'uploading' | 'saving' | 'complete';
  progressPct: number;
  currentFileIndex?: number;
  totalFiles?: number;
  statusText: string;
}

/**
 * Compresses an image client-side via HTML Canvas to maximize upload speed and minimize payload size.
 * Reduces 5-15MB camera images down to ~150-250KB WebP/JPEG while preserving visual clarity.
 */
export async function compressImage(
  file: File,
  maxWidth = 1280,
  maxHeight = 1280,
  quality = 0.82
): Promise<Blob> {
  // If not an image, return as-is
  if (!file.type.startsWith('image/')) {
    return file;
  }

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        let { width, height } = img;

        if (width > maxWidth || height > maxHeight) {
          if (width / height > maxWidth / maxHeight) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(file);
          return;
        }

        // Smooth image rendering
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);

        // Try WebP first, fallback to JPEG
        canvas.toBlob(
          (blob) => {
            if (blob && blob.size < file.size) {
              resolve(blob);
            } else {
              // Fallback to JPEG if WebP wasn't smaller or not supported
              canvas.toBlob(
                (jpegBlob) => {
                  resolve(jpegBlob || file);
                },
                'image/jpeg',
                quality
              );
            }
          },
          'image/webp',
          quality
        );
      };
      img.onerror = () => resolve(file);
    };
    reader.onerror = () => resolve(file);
  });
}

/**
 * Converts a Blob to a base64 Data URL for zero-dependency offline/storage-failure fallback.
 */
export function blobToDataURL(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/**
 * Uploads a file or blob directly to Firebase Storage with byte-level progress reporting and automatic retries.
 * If storage is unreachable or blocked, safely falls back to an optimized base64 string so work upload never breaks.
 */
export async function uploadFileWithRetry(
  blob: Blob | File,
  storagePath: string,
  onProgress?: (progressPct: number) => void,
  maxRetries = 3
): Promise<string> {
  let attempt = 0;
  let lastError: any = null;

  while (attempt < maxRetries) {
    attempt++;
    try {
      const storageRef = ref(storage, storagePath);
      const uploadTask = uploadBytesResumable(storageRef, blob, {
        contentType: blob.type || 'image/jpeg',
        cacheControl: 'public, max-age=31536000',
      });

      const downloadUrl = await new Promise<string>((resolve, reject) => {
        uploadTask.on(
          'state_changed',
          (snapshot) => {
            if (snapshot.totalBytes > 0 && onProgress) {
              const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
              onProgress(pct);
            }
          },
          (error) => {
            reject(error);
          },
          async () => {
            try {
              const url = await getDownloadURL(uploadTask.snapshot.ref);
              resolve(url);
            } catch (err) {
              reject(err);
            }
          }
        );
      });

      return downloadUrl;
    } catch (err: any) {
      lastError = err;
      console.warn(`Storage upload attempt ${attempt} failed for ${storagePath}:`, err);
      if (attempt < maxRetries) {
        // Exponential backoff
        await new Promise((res) => setTimeout(res, 800 * attempt));
      }
    }
  }

  // Fallback: If Storage bucket has CORS, permission, or network issues,
  // convert optimized compressed blob (<200KB) to data URL so the publish flow NEVER crashes!
  console.warn("Falling back to optimized data URL for image to ensure successful publish:", lastError);
  try {
    const dataUrl = await blobToDataURL(blob);
    return dataUrl;
  } catch (fallbackErr) {
    throw lastError || fallbackErr;
  }
}

/**
 * Optimizes and uploads multiple work photos in parallel with real-time aggregate progress.
 */
export async function uploadWorkImagesFast(
  files: File[],
  onProgressUpdate?: (info: UploadProgressInfo) => void
): Promise<string[]> {
  if (!files || files.length === 0) {
    return [];
  }

  // 1. Compression Stage (parallel)
  onProgressUpdate?.({
    stage: 'compressing',
    progressPct: 15,
    totalFiles: files.length,
    statusText: `Optimizing ${files.length} photo${files.length > 1 ? 's' : ''} for fast upload...`
  });

  const compressedBlobs = await Promise.all(
    files.map(async (file) => {
      try {
        return await compressImage(file, 1280, 1280, 0.82);
      } catch (err) {
        console.warn("Compression failed for file, using original:", err);
        return file;
      }
    })
  );

  // 2. Parallel Upload Stage
  onProgressUpdate?.({
    stage: 'uploading',
    progressPct: 30,
    totalFiles: files.length,
    statusText: `Uploading directly to cloud storage (0%)...`
  });

  const fileProgressMap: number[] = new Array(files.length).fill(0);

  const updateAggregateProgress = () => {
    const sum = fileProgressMap.reduce((acc, val) => acc + val, 0);
    const avgPct = Math.round(sum / files.length);
    // Scale upload progress from 30% to 90%
    const scaledPct = 30 + Math.round(avgPct * 0.6);
    onProgressUpdate?.({
      stage: 'uploading',
      progressPct: scaledPct,
      totalFiles: files.length,
      statusText: `Uploading directly to cloud storage (${avgPct}%)...`
    });
  };

  const uploadPromises = compressedBlobs.map(async (blob, index) => {
    const cleanFileName = files[index].name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `work_photos/${Date.now()}_${index}_${cleanFileName}`;
    
    return uploadFileWithRetry(blob, storagePath, (pct) => {
      fileProgressMap[index] = pct;
      updateAggregateProgress();
    });
  });

  const uploadedUrls = await Promise.all(uploadPromises);

  onProgressUpdate?.({
    stage: 'saving',
    progressPct: 95,
    totalFiles: files.length,
    statusText: 'Saving work post to database...'
  });

  return uploadedUrls;
}
