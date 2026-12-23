import { Work } from '../types';
import stitchingImg from '../assets/images/ryoven_stitching_ops_1797073428280.jpg';
import buttonImg from '../assets/images/ryoven_button_ops_1797073428278.jpg';
import labellingImg from '../assets/images/ryoven_labelling_ops_1797073428430.jpg';
import packagingImg from '../assets/images/ryoven_packaging_ops_1797073427694.jpg';
import embroideryImg from '../assets/images/ryoven_embroidery_ops_1797073427255.jpg';
import finishingImg from '../assets/images/ryoven_finishing_ops_1797073428558.jpg';

export type MarketplaceCategoryId =
  | 'all'
  | 'stitching'
  | 'packaging'
  | 'embroidery'
  | 'button'
  | 'label'
  | 'finishing'
  | 'sorting'
  | 'assembly'
  | 'other';

export interface MarketplaceCategoryDef {
  id: MarketplaceCategoryId;
  label: string;
  shortLabel: string;
  description: string;
  keywords: string[];
  image?: string;
  tileBgLight?: string;
  tileBgDark?: string;
}

export const MARKETPLACE_CATEGORIES: MarketplaceCategoryDef[] = [
  {
    id: 'all',
    label: 'All Available Work',
    shortLabel: 'All Work',
    description: 'Browse every open factory piecework batch near you.',
    keywords: [],
  },
  {
    id: 'stitching',
    label: 'Stitching & Sewing',
    shortLabel: 'Stitching',
    description: 'Lockstitch seams, overlock edging, and garment assembly.',
    keywords: ['stitch', 'sew', 'sewing', 'tailor', 'lockstitch', 'overlock', 'seam', 'hem', 'jeans'],
    image: stitchingImg,
    tileBgLight: '#F4EFEA',
    tileBgDark: '#1C1A18',
  },
  {
    id: 'packaging',
    label: 'Packaging',
    shortLabel: 'Packaging',
    description: 'Polybagging, box packing, sealing, and export kits.',
    keywords: ['pack', 'packing', 'packaging', 'polybag', 'carton', 'box', 'pouch', 'wrap'],
    image: packagingImg,
    tileBgLight: '#EEF2F5',
    tileBgDark: '#171B20',
  },
  {
    id: 'embroidery',
    label: 'Embroidery',
    shortLabel: 'Embroidery',
    description: 'Crest motifs, decorative threadwork, and patch detail.',
    keywords: ['embroider', 'embroidery', 'zari', 'sequin', 'motif', 'crest', 'patch', 'handwork'],
    image: embroideryImg,
    tileBgLight: '#F3EFF5',
    tileBgDark: '#1B1820',
  },
  {
    id: 'button',
    label: 'Button Attachment',
    shortLabel: 'Buttons',
    description: 'Precision buttoning, rivet placement, and snap fasteners.',
    keywords: ['button', 'buttons', 'rivet', 'snap', 'stud', 'hook', 'eyelet', 'kaja'],
    image: buttonImg,
    tileBgLight: '#EFF3EF',
    tileBgDark: '#171D18',
  },
  {
    id: 'label',
    label: 'Tag & Label Attachment',
    shortLabel: 'Tags & Labels',
    description: 'Woven neck tags, barcode stickers, and hang-tag ties.',
    keywords: ['tag', 'label', 'hang', 'barcode', 'sticker', 'brand', 'size'],
    image: labellingImg,
    tileBgLight: '#F6F1EA',
    tileBgDark: '#1D1A16',
  },
  {
    id: 'finishing',
    label: 'Folding & Finishing',
    shortLabel: 'Finishing',
    description: 'Thread trimming, pressing, checking, and flat folding.',
    keywords: ['fold', 'finish', 'finishing', 'trim', 'thread', 'press', 'steam', 'iron'],
    image: finishingImg,
    tileBgLight: '#F2F1EE',
    tileBgDark: '#19191B',
  },
  {
    id: 'sorting',
    label: 'Sorting & Counting',
    shortLabel: 'Sorting',
    description: 'Shade segregation, size sorting, and piece-count checks.',
    keywords: ['sort', 'sorting', 'count', 'counting', 'segregate', 'grade', 'inspect', 'quality'],
  },
  {
    id: 'assembly',
    label: 'Assembly Work',
    shortLabel: 'Assembly',
    description: 'Component pairing, kit assembly, and light fabrication.',
    keywords: ['assembl', 'kit', 'pair', 'lace', 'drawstring', 'strap', 'zipper', 'buckle'],
  },
  {
    id: 'other',
    label: 'Other Piecework',
    shortLabel: 'Other',
    description: 'Custom short-run production and specialized craft batches.',
    keywords: [],
  },
];

export const POPULAR_CATEGORY_IDS: MarketplaceCategoryId[] = [
  'stitching',
  'packaging',
  'embroidery',
  'button',
  'label',
];

export const HERO_FEATURED_VISUALS = [
  {
    id: 'stitching',
    caption: 'Apparel Stitching & Seam Operations',
    image: stitchingImg,
    alt: 'Garment worker operating industrial lockstitch sewing machine',
  },
  {
    id: 'packaging',
    caption: 'Batch Packaging & Dispatch Units',
    image: packagingImg,
    alt: 'Industrial packaging workbench with cartons and polybags',
  },
  {
    id: 'finishing',
    caption: 'Quality Inspection & Final Finishing',
    image: finishingImg,
    alt: 'Garment inspection and folding table in workshop',
  },
];

export const PROMO_THUMBS = {
  newOpportunities: embroideryImg,
  nearbyWork: packagingImg,
};

export function inferWorkCategory(work: Work): MarketplaceCategoryDef {
  const explicit = ((work as any).category || '').toString().toLowerCase();
  const haystack = `${explicit} ${work.name || ''} ${work.description || ''}`.toLowerCase();

  for (const cat of MARKETPLACE_CATEGORIES) {
    if (cat.id === 'all' || cat.id === 'other') continue;
    if (cat.keywords.some((kw) => haystack.includes(kw))) {
      return cat;
    }
  }
  return MARKETPLACE_CATEGORIES.find((c) => c.id === 'other')!;
}

export function resolveCategoryFromParam(param: string | null): MarketplaceCategoryId {
  if (!param) return 'all';
  const normalized = param.trim().toLowerCase();
  if (!normalized || normalized === 'all') return 'all';

  for (const cat of MARKETPLACE_CATEGORIES) {
    if (cat.id === normalized || cat.label.toLowerCase() === normalized || cat.shortLabel.toLowerCase() === normalized) {
      return cat.id;
    }
    if (cat.keywords.some((kw) => normalized.includes(kw))) {
      return cat.id;
    }
  }
  return 'all';
}
