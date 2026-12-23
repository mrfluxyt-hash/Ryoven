import stitchingImg from '../assets/images/ryoven_stitching_ops_1797073428280.jpg';
import buttonImg from '../assets/images/ryoven_button_ops_1797073428278.jpg';
import labellingImg from '../assets/images/ryoven_labelling_ops_1797073428430.jpg';
import packagingImg from '../assets/images/ryoven_packaging_ops_1797073427694.jpg';
import embroideryImg from '../assets/images/ryoven_embroidery_ops_1797073427255.jpg';
import finishingImg from '../assets/images/ryoven_finishing_ops_1797073428558.jpg';

export interface CategoryItem {
  number: string;
  title: string;
  query: string;
  description: string;
  image: string;
  imageAlt: string;
}

export interface ProcessStage {
  number: string;
  title: string;
  description: string;
}

export interface GallerySlide {
  id: string;
  indexLabel: string;
  title: string;
  operation: string;
  query: string;
  image: string;
  alt: string;
}

export const WORK_CATEGORIES: CategoryItem[] = [
  {
    number: '01',
    title: 'Stitching & Sewing',
    query: 'Stitching',
    description:
      'Lockstitch assembly, overlock edging, seam reinforcement, and uniform stitching runs.',
    image: stitchingImg,
    imageAlt: 'Industrial lockstitch sewing workstation in apparel factory',
  },
  {
    number: '02',
    title: 'Button Attachment',
    query: 'Button',
    description:
      'Precision machine and hand buttoning for woven shirts, denim jackets, and workwear.',
    image: buttonImg,
    imageAlt: 'Garment button attachment presser foot and matte utility buttons',
  },
  {
    number: '03',
    title: 'Tag & Label Attachment',
    query: 'Label',
    description:
      'Woven neck labels, care instruction tabs, size stickers, and kraft hang-tag fastening.',
    image: labellingImg,
    imageAlt: 'Attaching woven brand labels and kraft hang-tags to folded knitwear',
  },
  {
    number: '04',
    title: 'Packaging & Packing',
    query: 'Packing',
    description:
      'Individual polybagging, carton counting, barcode sealing, and export box preparation.',
    image: packagingImg,
    imageAlt: 'Warehouse packaging workbench with kraft shipping cartons and polybags',
  },
  {
    number: '05',
    title: 'Embroidery',
    query: 'Embroidery',
    description:
      'Multi-needle crest logos, decorative seam motifs, and custom patch needlework.',
    image: embroideryImg,
    imageAlt: 'Multi-needle industrial embroidery machine stitching geometric motif',
  },
  {
    number: '06',
    title: 'Folding & Finishing',
    query: 'Finishing',
    description:
      'Loose thread trimming, steam pressing, dimension inspection, and retail-ready folding.',
    image: finishingImg,
    imageAlt: 'Quality inspector measuring and folding cotton garments on workshop table',
  },
];

export const PROCESS_STAGES: ProcessStage[] = [
  {
    number: '01',
    title: 'Work Request',
    description:
      'Factories submit batch volume, piece-rate pay, category specs, and completion deadline.',
  },
  {
    number: '02',
    title: 'Work Listing',
    description:
      'Approved piecework orders publish directly to verified workers near the dispatch unit.',
  },
  {
    number: '03',
    title: 'Worker Assignment',
    description:
      'Nearby artisans select manageable piece counts and confirm pickup availability.',
  },
  {
    number: '04',
    title: 'Material Distribution',
    description:
      'Cut panels, thread cones, labels, and trims are handed off with clear batch counts.',
  },
  {
    number: '05',
    title: 'Quality Inspection',
    description:
      'Completed garments undergo seam, alignment, and defect count checks upon return.',
  },
  {
    number: '06',
    title: 'Completion & Payment',
    description:
      'Approved piece quantities lock in automatically for transparent worker settlement.',
  },
];

export const GALLERY_SHOWCASE: GallerySlide[] = [
  {
    id: 'stitching',
    indexLabel: '01',
    title: 'Garment Stitching',
    operation: 'Juki lockstitch & heavy seam lines',
    query: 'Stitching',
    image: stitchingImg,
    alt: 'Garment stitching operation on industrial sewing machine',
  },
  {
    id: 'packaging',
    indexLabel: '02',
    title: 'Packaging Operations',
    operation: 'Polybagging, carton taping & dispatch kits',
    query: 'Packing',
    image: packagingImg,
    alt: 'Packaging operations on steel warehouse table with kraft cartons',
  },
  {
    id: 'labelling',
    indexLabel: '03',
    title: 'Label Attachment',
    operation: 'Woven neck tags, barcodes & hang-tags',
    query: 'Label',
    image: labellingImg,
    alt: 'Label attachment and hang-tag fastening on knitwear garments',
  },
  {
    id: 'embroidery',
    indexLabel: '04',
    title: 'Embroidery & Crests',
    operation: 'Multi-needle geometric threadwork',
    query: 'Embroidery',
    image: embroideryImg,
    alt: 'Industrial multi-needle embroidery head stitching dark canvas',
  },
  {
    id: 'finishing',
    indexLabel: '05',
    title: 'Finishing & Inspection',
    operation: 'Measurement checks, steam press & fold',
    query: 'Finishing',
    image: finishingImg,
    alt: 'Quality inspection and garment finishing table',
  },
  {
    id: 'buttons',
    indexLabel: '06',
    title: 'Button Attachment',
    operation: 'Precision presser-foot shirting fastening',
    query: 'Button',
    image: buttonImg,
    alt: 'Industrial button sewing machine fastening matte black buttons',
  },
];
