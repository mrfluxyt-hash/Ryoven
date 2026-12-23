import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../firebase';
import { ImagePlus, X, Save, MapPin, Navigation, PlusCircle, CheckCircle2, AlertCircle, RefreshCw, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../../AuthContext';
import { uploadWorkImagesFast, UploadProgressInfo } from '../../utils/uploadOptimizer';

export default function AddWork() {
  const { user } = useAuth();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [videoLink, setVideoLink] = useState('');
  const [minPieces, setMinPieces] = useState(100);
  const [totalPieces, setTotalPieces] = useState(1000);
  const [pricePerPiece, setPricePerPiece] = useState(3);
  
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [directPhotoUrl, setDirectPhotoUrl] = useState('');
  const [urlPhotos, setUrlPhotos] = useState<string[]>([]);
  
  const [location, setLocation] = useState<{lat: number, lng: number} | null>(null);
  const [locationStatus, setLocationStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');

  const [submitting, setSubmitting] = useState(false);
  const [progressInfo, setProgressInfo] = useState<UploadProgressInfo | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const captureLocation = () => {
    setLocationStatus('loading');
    if (!navigator.geolocation) {
      setLocationStatus('error');
      return;
    }
    
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        });
        setLocationStatus('success');
      },
      () => {
        setLocationStatus('error');
      }
    );
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selectedFiles = (Array.from(e.target.files) as File[]).filter(f => f.type.startsWith('image/'));
      const remainingSlots = 5 - (files.length + urlPhotos.length);
      const filesToAdd = selectedFiles.slice(0, remainingSlots);
      
      setFiles(prev => [...prev, ...filesToAdd]);
      const newPreviews = filesToAdd.map(file => URL.createObjectURL(file));
      setPreviews(prev => [...prev, ...newPreviews]);
      setError('');
    }
  };

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
    setPreviews(prev => {
      URL.revokeObjectURL(prev[index]);
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleAddUrlPhoto = () => {
    if (!directPhotoUrl.trim()) return;
    if (files.length + urlPhotos.length >= 5) {
      setError("Maximum 5 photos allowed.");
      return;
    }
    setUrlPhotos(prev => [...prev, directPhotoUrl.trim()]);
    setDirectPhotoUrl('');
    setError('');
  };

  const removeUrlPhoto = (index: number) => {
    setUrlPhotos(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const trimmedName = name.trim();
    const trimmedDesc = description.trim();

    if (!trimmedName) {
      setError("Please provide a valid Work Name.");
      return;
    }

    if (!trimmedDesc) {
      setError("Please provide a Work Description.");
      return;
    }

    const cleanMin = Math.max(1, Math.round(Number(minPieces) || 1));
    const cleanTotal = Math.max(cleanMin, Math.round(Number(totalPieces) || cleanMin));
    const cleanPrice = Math.max(1, Math.round(Number(pricePerPiece) || 1));

    if (cleanMin > cleanTotal) {
      setError("Minimum pieces cannot be greater than total pieces.");
      return;
    }

    setSubmitting(true);
    setError('');
    setProgressInfo({
      stage: 'compressing',
      progressPct: 10,
      statusText: 'Preparing photos for high-speed upload...'
    });

    try {
      // 1. Fast, optimized parallel upload directly to Storage with retry
      let uploadedUrls: string[] = [];
      if (files.length > 0) {
        uploadedUrls = await uploadWorkImagesFast(files, (info) => {
          setProgressInfo(info);
        });
      }

      // Combine uploaded photos with any direct URLs
      const allPhotos = [...uploadedUrls, ...urlPhotos];

      setProgressInfo({
        stage: 'saving',
        progressPct: 95,
        statusText: 'Saving work post to database...'
      });

      // 2. Safe Firestore Document Payload (No undefined fields)
      const workData: Record<string, any> = {
        name: trimmedName,
        photos: allPhotos,
        description: trimmedDesc,
        videoLink: (videoLink || '').trim(),
        minPieces: cleanMin,
        totalPieces: cleanTotal,
        remainingPieces: cleanTotal,
        pricePerPiece: cleanPrice,
        status: 'available',
        createdAt: serverTimestamp(),
        assignedAdmins: user?.uid ? [user.uid] : []
      };

      if (location && typeof location.lat === 'number' && typeof location.lng === 'number') {
        workData.location = {
          lat: location.lat,
          lng: location.lng
        };
      }

      await addDoc(collection(db, 'work'), workData);

      setProgressInfo({
        stage: 'complete',
        progressPct: 100,
        statusText: 'Work published successfully!'
      });

      setSuccess(true);
    } catch (err: any) {
      console.error("Error publishing work:", err);
      const errorMsg = err?.message || "An error occurred while publishing work.";
      setError(`Publish failed: ${errorMsg}`);
      try {
        handleFirestoreError(err, OperationType.CREATE, 'work');
      } catch (_) {
        // Logged
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="flex-grow flex items-center justify-center p-4 bg-theme-main transition-colors">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-theme-surface rounded-3xl p-12 text-center shadow-[0_0_50px_rgba(255,107,0,0.1)] border border-theme max-w-lg w-full relative overflow-hidden transition-colors"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-green-500/10 blur-[80px] rounded-full pointer-events-none"></div>
          
          <div className="w-20 h-20 bg-green-500/20 border border-green-500/50 text-green-500 rounded-[2rem] flex items-center justify-center mx-auto mb-8 shadow-[0_0_30px_rgba(34,197,94,0.3)]">
            <Save size={40} />
          </div>
          <h2 className="text-3xl font-black mb-4 uppercase tracking-tighter text-theme-main">Work Published Successfully!</h2>
          <p className="text-theme-muted mb-10 font-medium">The piece-work is now available to nearby workers.</p>
          
          <div className="flex flex-col gap-3">
            <button 
              onClick={() => navigate('/admin/all-work')}
              className="w-full py-4 rounded-xl font-black tracking-widest text-black bg-primary shadow-lg hover:shadow-[0_0_20px_rgba(255,107,0,0.3)] hover:scale-105 transition-all"
            >
              VIEW WORK
            </button>
            <button 
              onClick={() => navigate('/admin')}
              className="w-full py-4 rounded-xl font-bold tracking-wider bg-theme-surface-alt hover:bg-slate-200 dark:hover:bg-[#222] text-theme-main border border-theme transition-colors"
            >
              BACK TO DASHBOARD
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex-grow py-2 relative transition-colors">
      <div className="max-w-4xl mx-auto relative z-10">
        <div className="mb-8">
          <h1 className="text-4xl font-black mb-2 tracking-tighter uppercase text-theme-main">Publish New Work</h1>
          <p className="text-theme-muted font-medium">Add a new piece-work listing for users to apply.</p>
        </div>

        <div className="bg-theme-surface rounded-3xl p-8 lg:p-12 border border-theme shadow-2xl relative overflow-hidden transition-colors">
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 blur-[80px] rounded-full pointer-events-none"></div>

          <form onSubmit={handleSubmit} className="space-y-8 relative z-10">
            
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-theme-muted mb-2">Work Name</label>
              <input
                type="text"
                placeholder="e.g. Jeans Button Attaching"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-5 py-4 rounded-xl border border-theme bg-theme-surface-alt focus:outline-none focus:border-primary/50 text-theme-main shadow-inner font-medium transition-colors"
                required
                maxLength={200}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-bold uppercase tracking-widest text-theme-muted">
                  Work Photos ({files.length + urlPhotos.length}/5)
                </label>
                <span className="text-[10px] font-bold text-primary flex items-center gap-1">
                  <Zap size={12} /> Auto-compressed & Fast Cloud Upload
                </span>
              </div>

              {/* Photo Previews */}
              <div className="flex flex-wrap gap-4 mb-4">
                {previews.map((preview, index) => (
                  <div key={`file-${index}`} className="relative w-32 h-32 rounded-2xl overflow-hidden border border-theme group shadow-lg">
                    <img src={preview} alt="preview" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                    <button
                      type="button"
                      onClick={() => removeFile(index)}
                      className="absolute top-2 right-2 p-1.5 bg-black/80 backdrop-blur-sm text-white rounded-lg hover:bg-primary hover:text-black transition-colors"
                      title="Remove Photo"
                    >
                      <X size={16} />
                    </button>
                    <span className="absolute bottom-1 left-2 text-[9px] font-bold text-white bg-black/60 px-1.5 py-0.5 rounded">
                      Local
                    </span>
                  </div>
                ))}

                {urlPhotos.map((url, index) => (
                  <div key={`url-${index}`} className="relative w-32 h-32 rounded-2xl overflow-hidden border border-theme group shadow-lg">
                    <img src={url} alt="preview" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                    <button
                      type="button"
                      onClick={() => removeUrlPhoto(index)}
                      className="absolute top-2 right-2 p-1.5 bg-black/80 backdrop-blur-sm text-white rounded-lg hover:bg-primary hover:text-black transition-colors"
                      title="Remove Photo"
                    >
                      <X size={16} />
                    </button>
                    <span className="absolute bottom-1 left-2 text-[9px] font-bold text-white bg-black/60 px-1.5 py-0.5 rounded">
                      URL
                    </span>
                  </div>
                ))}
                
                {files.length + urlPhotos.length < 5 && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-32 h-32 rounded-2xl border-2 border-dashed border-slate-300 dark:border-white/10 flex flex-col items-center justify-center text-theme-muted hover:text-primary hover:border-primary/50 transition-colors bg-theme-surface-alt shadow-inner cursor-pointer group"
                  >
                    <ImagePlus size={28} className="mb-2 group-hover:scale-110 transition-transform" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Add Photo</span>
                  </button>
                )}
              </div>

              {/* Direct image URL input option */}
              {files.length + urlPhotos.length < 5 && (
                <div className="flex gap-2 mb-2">
                  <input
                    type="url"
                    placeholder="Or paste an image web URL (e.g. https://...)"
                    value={directPhotoUrl}
                    onChange={(e) => setDirectPhotoUrl(e.target.value)}
                    className="flex-grow px-4 py-2.5 rounded-xl border border-theme bg-theme-surface-alt text-xs font-medium text-theme-main focus:outline-none focus:border-primary transition-colors"
                  />
                  <button
                    type="button"
                    onClick={handleAddUrlPhoto}
                    className="px-4 py-2.5 rounded-xl bg-theme-surface-alt hover:bg-primary border border-theme hover:border-primary text-theme-main hover:text-black text-xs font-bold uppercase tracking-wider transition-colors"
                  >
                    Attach Link
                  </button>
                </div>
              )}

              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept="image/*" 
                multiple
                onChange={handleFileSelect}
              />
              <p className="text-[10px] uppercase tracking-wider text-theme-muted font-bold">
                Upload up to 5 photos. Files are automatically compressed for maximum upload speed.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-theme-muted mb-2">Work Description</label>
              <textarea
                rows={5}
                placeholder="Explain what needs to be done, how it should be completed, and important instructions..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-5 py-4 rounded-xl border border-theme bg-theme-surface-alt focus:outline-none focus:border-primary/50 text-theme-main shadow-inner font-medium resize-none transition-colors"
                required
                maxLength={5000}
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-theme-muted mb-2">Video Link (Optional)</label>
              <input
                type="url"
                placeholder="e.g. YouTube or Google Drive link"
                value={videoLink}
                onChange={(e) => setVideoLink(e.target.value)}
                className="w-full px-5 py-4 rounded-xl border border-theme bg-theme-surface-alt focus:outline-none focus:border-primary/50 text-theme-main shadow-inner font-medium transition-colors"
                maxLength={500}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-theme-muted mb-2">Price / Piece (₹)</label>
                <input
                  type="number"
                  min="1"
                  value={pricePerPiece}
                  onChange={(e) => setPricePerPiece(Number(e.target.value))}
                  className="w-full px-5 py-4 rounded-xl border border-theme bg-theme-surface-alt focus:outline-none focus:border-primary/50 text-theme-main shadow-inner font-medium text-lg transition-colors"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-theme-muted mb-2">Min Pieces</label>
                <input
                  type="number"
                  min="1"
                  value={minPieces}
                  onChange={(e) => setMinPieces(Number(e.target.value))}
                  className="w-full px-5 py-4 rounded-xl border border-theme bg-theme-surface-alt focus:outline-none focus:border-primary/50 text-theme-main shadow-inner font-medium text-lg transition-colors"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-theme-muted mb-2">Total Pieces</label>
                <input
                  type="number"
                  min={minPieces}
                  value={totalPieces}
                  onChange={(e) => setTotalPieces(Number(e.target.value))}
                  className="w-full px-5 py-4 rounded-xl border border-theme bg-theme-surface-alt focus:outline-none focus:border-primary/50 text-theme-main shadow-inner font-medium text-lg transition-colors"
                  required
                />
              </div>
            </div>

            {/* Location Section */}
            <div className="p-6 rounded-2xl bg-gradient-to-r from-primary/10 to-transparent border border-primary/20 shadow-inner">
              <label className="block text-xs font-bold uppercase tracking-widest text-theme-main mb-4">Work Location</label>
              <div className="flex flex-col sm:flex-row items-center gap-4">
                <button 
                  type="button"
                  onClick={captureLocation}
                  className="w-full sm:w-auto px-6 py-4 bg-theme-surface-alt hover:bg-primary border border-theme hover:border-primary rounded-xl font-bold tracking-widest text-theme-muted hover:text-black transition-all flex items-center justify-center gap-2"
                >
                  <Navigation size={20} />
                  {locationStatus === 'loading' ? 'LOCATING...' : 'SET CURRENT LOCATION'}
                </button>
                <div className="text-sm font-medium">
                  {locationStatus === 'success' && <span className="text-primary flex items-center gap-2"><MapPin size={16}/> Location saved successfully.</span>}
                  {locationStatus === 'error' && <span className="text-red-500">Failed to get location. Please allow access.</span>}
                  {locationStatus === 'idle' && <span className="text-theme-muted">Required for nearby discovery (1-2 KM radius)</span>}
                </div>
              </div>
            </div>

            {/* Progress / Status Bar during upload */}
            <AnimatePresence>
              {submitting && progressInfo && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="p-5 rounded-2xl bg-theme-surface-alt border border-primary/30 shadow-inner space-y-3"
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-theme-main flex items-center gap-2">
                      <RefreshCw size={14} className="animate-spin text-primary" />
                      {progressInfo.statusText}
                    </span>
                    <span className="text-primary font-mono">{progressInfo.progressPct}%</span>
                  </div>

                  {/* Visual Progress Bar */}
                  <div className="w-full h-2.5 bg-slate-200 dark:bg-[#222] rounded-full overflow-hidden">
                    <motion.div
                      className="h-full bg-primary"
                      initial={{ width: '0%' }}
                      animate={{ width: `${progressInfo.progressPct}%` }}
                      transition={{ duration: 0.3 }}
                    />
                  </div>

                  <div className="flex justify-between text-[10px] text-theme-muted font-bold uppercase tracking-wider">
                    <span className={progressInfo.progressPct >= 15 ? 'text-primary' : ''}>1. Compress</span>
                    <span className={progressInfo.progressPct >= 60 ? 'text-primary' : ''}>2. Direct Storage</span>
                    <span className={progressInfo.progressPct >= 95 ? 'text-primary' : ''}>3. Save Post</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {error && (
              <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-500 dark:text-red-400 font-bold rounded-xl text-center text-sm flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-left">
                  <AlertCircle size={18} className="shrink-0" />
                  <span>{error}</span>
                </div>
                <button
                  type="button"
                  onClick={handleSubmit}
                  className="px-3 py-1.5 rounded-lg bg-red-500 text-white text-xs font-black uppercase tracking-wider hover:bg-red-600 transition-colors shrink-0"
                >
                  Retry
                </button>
              </div>
            )}

            <div className="pt-6 border-t border-theme">
              <button 
                type="submit"
                disabled={submitting}
                className="w-full py-5 rounded-xl font-black tracking-widest text-lg bg-primary hover:bg-primary-hover text-black shadow-lg dark:shadow-[0_0_30px_rgba(255,107,0,0.2)] dark:hover:shadow-[0_0_40px_rgba(255,107,0,0.4)] transition-all hover:-translate-y-1 disabled:opacity-50 flex items-center justify-center gap-3 cursor-pointer"
              >
                {submitting ? (
                  <>
                    <div className="animate-spin h-6 w-6 border-2 border-black border-t-transparent rounded-full" />
                    <span>{progressInfo ? progressInfo.statusText : 'PUBLISHING...'}</span>
                  </>
                ) : (
                  <>
                    <PlusCircle size={24} />
                    <span>PUBLISH WORK</span>
                  </>
                )}
              </button>
            </div>

          </form>
        </div>
      </div>
    </div>
  );
}
