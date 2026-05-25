import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { ArchiveItem, Category, defaultSubcategories } from '../data/archive';
import { archiveApi, getCategories, ApiArchiveItem } from '../services/api';

interface ArchiveContextType {
  items: ArchiveItem[];
  isLoading: boolean;
  error: string | null;
  subcategoryMap: Record<string, string[]>;
  addItemWithUrl: (data: Omit<ArchiveItem, 'id'> & { image_url: string }) => Promise<void>;
  addItemWithFile: (data: Omit<ArchiveItem, 'id'> & { image_file: File }) => Promise<void>;
  addItem: (item: Omit<ArchiveItem, 'id'> & { image_url?: string; image_file?: File }) => Promise<void>;
  deleteItem: (id: string) => Promise<void>;
  getSubcategories: (category: Category) => string[];
  refresh: () => Promise<void>;
}

const ArchiveContext = createContext<ArchiveContextType | undefined>(undefined);

function toArchiveItem(raw: ApiArchiveItem): ArchiveItem {
  return {
    id: raw.id,
    title: raw.title,
    category: raw.category as Category,
    subcategory: raw.subcategory || undefined,
    image: raw.image,
    year: raw.year || undefined,
    location: raw.location || undefined,
    reflection: raw.reflection,
    tags: raw.tags ?? [],
    mood: raw.mood,
  };
}

export function ArchiveProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ArchiveItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [subcategoryMap, setSubcategoryMap] = useState<Record<string, string[]>>(
    defaultSubcategories as Record<string, string[]>
  );

  const fetchItems = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const raw = await archiveApi.list();
      const arr: ApiArchiveItem[] = Array.isArray(raw)
        ? raw
        : (raw as any).results ?? [];
      setItems(arr.map(toArchiveItem));
    } catch (e: any) {
      setError(e.message ?? 'Failed to load archive items');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const map = await getCategories();
      setSubcategoryMap(map);
    } catch {
      // Non-fatal
    }
  };

  useEffect(() => {
    fetchItems();
    fetchCategories();
  }, []);

  const addItemWithUrl = async (data: Omit<ArchiveItem, 'id'> & { image_url: string }) => {
    const created = await archiveApi.createWithUrl({
      title: data.title,
      category: data.category,
      subcategory: data.subcategory,
      image_url: data.image_url,
      year: data.year,
      location: data.location,
      reflection: data.reflection,
      tags: data.tags,
      mood: data.mood,
    });
    setItems((prev) => [toArchiveItem(created), ...prev]);
    fetchCategories();
  };

  const addItemWithFile = async (data: Omit<ArchiveItem, 'id'> & { image_file: File }) => {
    const created = await archiveApi.createWithFile({
      title: data.title,
      category: data.category,
      subcategory: data.subcategory,
      image_file: data.image_file,
      year: data.year,
      location: data.location,
      reflection: data.reflection,
      tags: data.tags,
      mood: data.mood,
    });
    setItems((prev) => [toArchiveItem(created), ...prev]);
    fetchCategories();
  };

  const addItem = async (item: Omit<ArchiveItem, 'id'> & { image_url?: string; image_file?: File }) => {
    if (item.image_file) {
      await addItemWithFile({ ...item, image_file: item.image_file });
    } else {
      await addItemWithUrl({ ...item, image_url: item.image_url ?? item.image });
    }
  };

  const deleteItem = async (id: string) => {
    await archiveApi.delete(id);
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const getSubcategories = (category: Category): string[] => {
    return subcategoryMap[category] ?? defaultSubcategories[category] ?? [];
  };

  return (
    <ArchiveContext.Provider
      value={{
        items,
        isLoading,
        error,
        subcategoryMap,
        addItemWithUrl,
        addItemWithFile,
        addItem,
        deleteItem,
        getSubcategories,
        refresh: fetchItems,
      }}
    >
      {children}
    </ArchiveContext.Provider>
  );
}

export function useArchive() {
  const ctx = useContext(ArchiveContext);
  if (!ctx) throw new Error('useArchive must be used within ArchiveProvider');
  return ctx;
}
