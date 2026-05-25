/**
 * archive.ts — type definitions and static defaults.
 *
 * The actual item data now comes from the Django backend.
 * ArchiveContext fetches it via /api/items/ on mount.
 * The static `archiveData` array below is kept only as a
 * last-resort fallback used during local development
 * if the backend is unreachable.
 */

export type Category =
  | 'flowers'
  | 'fashion'
  | 'art'
  | 'machines'
  | 'architecture';

export interface ArchiveItem {
  id: string;
  title: string;
  category: Category;
  subcategory?: string;
  image: string;       // Resolved URL — either uploaded file or external URL
  year?: string;
  location?: string;
  reflection: string;
  tags: string[];
  mood: string;
}

/** Mirrors DEFAULT_SUBCATEGORIES in the Django backend. */
export const defaultSubcategories: Record<Category, string[]> = {
  flowers: [],
  fashion: [],
  art: [],
  machines: ['cars', 'motorcycles', 'airplanes', 'computers'],
  architecture: ['brutalist', 'modernist', 'classical', 'interiors'],
};

/**
 * Static seed data — only used if the API is unreachable.
 * When the backend is running, ArchiveContext ignores this.
 */
export const archiveData: ArchiveItem[] = [];
