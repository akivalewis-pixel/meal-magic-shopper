import React, { createContext, useCallback, useContext, useEffect, useMemo, useState, ReactNode } from "react";
import { useToast } from "@/hooks/use-toast";
import { logger } from "@/utils/logger";
import {
  FALLBACK_CATEGORY,
  buildCategoryList,
  defaultCategoryLabel,
  isDefaultCategory,
  moveCategoryInList,
  resolveCategoryId,
} from "@/utils/categories";

interface CustomCategoriesContextType {
  customCategories: string[];
  defaultCategoryOverrides: Record<string, string>;
  /** Adds a category and returns its id; returns the existing id when the name is already in use. */
  addCustomCategory: (categoryName: string) => string | null;
  /** Deletes any category except "Other"; its items are shown under "Other". */
  removeCategory: (category: string) => void;
  removeCustomCategory: (categoryName: string) => void;
  /** Renames any category; items keep their category and show the new name everywhere. */
  renameCategory: (category: string, newName: string) => void;
  addDefaultCategoryOverride: (originalName: string, newName: string) => void;
  removeDefaultCategoryOverride: (originalName: string) => void;
  moveCategory: (category: string, direction: "up" | "down") => void;
  resetCategoriesToDefault: () => void;
  /** Categories in the user's shopping order. */
  getAllCategories: () => string[];
  getCategoryDisplayName: (category: string) => string;
  /** The category an item is shown under: deleted ones fall back to "Other". */
  resolveCategory: (category: string | null | undefined) => string;
}

const CustomCategoriesContext = createContext<CustomCategoriesContextType | undefined>(undefined);

const STORAGE_KEYS = {
  custom: "mealPlannerCustomCategories",
  overrides: "mealPlannerDefaultCategoryOverrides",
  order: "mealPlannerCategoryOrder",
  deleted: "mealPlannerDeletedCategories",
};

function readStored<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(key);
    return saved ? (JSON.parse(saved) as T) : fallback;
  } catch (error) {
    logger.error("Error loading saved categories:", key, error);
    return fallback;
  }
}

export function CustomCategoriesProvider({ children }: { children: ReactNode }) {
  const { toast } = useToast();
  const [customCategories, setCustomCategories] = useState<string[]>([]);
  const [defaultCategoryOverrides, setDefaultCategoryOverrides] = useState<Record<string, string>>({});
  const [categoryOrder, setCategoryOrder] = useState<string[]>([]);
  const [deletedCategories, setDeletedCategories] = useState<string[]>([]);
  const [isInitialized, setIsInitialized] = useState(false);

  // Load initial data from localStorage once on mount
  useEffect(() => {
    setCustomCategories(readStored<string[]>(STORAGE_KEYS.custom, []));
    setCategoryOrder(readStored<string[]>(STORAGE_KEYS.order, []));
    setDeletedCategories(readStored<string[]>(STORAGE_KEYS.deleted, []));

    // Migration: fold in names saved by the old useCategoryNames hook
    const oldNames = readStored<Record<string, string>>("mealPlannerCustomCategoryNames", {});
    localStorage.removeItem("mealPlannerCustomCategoryNames");
    setDefaultCategoryOverrides({
      ...readStored<Record<string, string>>(STORAGE_KEYS.overrides, {}),
      ...oldNames,
    });

    setIsInitialized(true);
  }, []);

  // Save to localStorage (only after initialization)
  useEffect(() => {
    if (!isInitialized) return;
    localStorage.setItem(STORAGE_KEYS.custom, JSON.stringify(customCategories));
    localStorage.setItem(STORAGE_KEYS.overrides, JSON.stringify(defaultCategoryOverrides));
    localStorage.setItem(STORAGE_KEYS.order, JSON.stringify(categoryOrder));
    localStorage.setItem(STORAGE_KEYS.deleted, JSON.stringify(deletedCategories));
  }, [customCategories, defaultCategoryOverrides, categoryOrder, deletedCategories, isInitialized]);

  const orderedCategories = useMemo(
    () => buildCategoryList({ customCategories, deletedCategories, savedOrder: categoryOrder }),
    [customCategories, deletedCategories, categoryOrder],
  );

  const getAllCategories = useCallback(() => orderedCategories, [orderedCategories]);

  const getCategoryDisplayName = useCallback(
    (category: string) => defaultCategoryOverrides[category] || defaultCategoryLabel(category),
    [defaultCategoryOverrides],
  );

  const resolveCategory = useCallback(
    (category: string | null | undefined) => resolveCategoryId(category, deletedCategories),
    [deletedCategories],
  );

  /** The category already using this name (as its id or its shown name), if any. */
  const findByName = useCallback(
    (name: string, ignore?: string) => {
      const wanted = name.trim().toLowerCase();
      return orderedCategories.find(
        (id) =>
          id !== ignore &&
          (id.toLowerCase() === wanted || getCategoryDisplayName(id).toLowerCase() === wanted),
      );
    },
    [orderedCategories, getCategoryDisplayName],
  );

  const addCustomCategory = useCallback(
    (categoryName: string): string | null => {
      const trimmedName = categoryName.trim();
      if (!trimmedName) return null;

      const existing = findByName(trimmedName);
      if (existing) {
        toast({
          title: "Category Already Exists",
          description: `"${getCategoryDisplayName(existing)}" is already in your categories`,
        });
        return existing;
      }

      // Adding back a category that was deleted restores it, with the items it had.
      const deleted = deletedCategories.find((id) => id.toLowerCase() === trimmedName.toLowerCase());
      const id = deleted ?? trimmedName;
      if (deleted) {
        setDeletedCategories((prev) => prev.filter((cat) => cat !== deleted));
      }
      if (!isDefaultCategory(id)) {
        setCustomCategories((prev) => (prev.includes(id) ? prev : [...prev, id]));
      }
      toast({
        title: "Category Added",
        description: `"${trimmedName}" has been added to your categories`,
      });
      return id;
    },
    [findByName, getCategoryDisplayName, deletedCategories, toast],
  );

  const removeCategory = useCallback(
    (category: string) => {
      if (category === FALLBACK_CATEGORY) return;
      const displayName = getCategoryDisplayName(category);
      setCustomCategories((prev) => prev.filter((cat) => cat !== category));
      setDeletedCategories((prev) => (prev.includes(category) ? prev : [...prev, category]));
      setCategoryOrder((prev) => prev.filter((cat) => cat !== category));
      setDefaultCategoryOverrides((prev) => {
        const updated = { ...prev };
        delete updated[category];
        return updated;
      });
      toast({
        title: "Category Removed",
        description: `"${displayName}" was removed. Its items are now under "${getCategoryDisplayName(FALLBACK_CATEGORY)}".`,
      });
    },
    [getCategoryDisplayName, toast],
  );

  const renameCategory = useCallback(
    (category: string, newName: string) => {
      const trimmedName = newName.trim();
      if (!trimmedName || trimmedName === getCategoryDisplayName(category)) return;

      if (findByName(trimmedName, category)) {
        toast({
          title: "Category Already Exists",
          description: `"${trimmedName}" is already in your categories`,
        });
        return;
      }

      const previousName = getCategoryDisplayName(category);
      setDefaultCategoryOverrides((prev) => {
        const updated = { ...prev };
        // Going back to the built-in name needs no saved rename.
        if (trimmedName === defaultCategoryLabel(category)) delete updated[category];
        else updated[category] = trimmedName;
        return updated;
      });
      toast({
        title: "Category Renamed",
        description: `"${previousName}" renamed to "${trimmedName}"`,
      });
    },
    [findByName, getCategoryDisplayName, toast],
  );

  const removeDefaultCategoryOverride = useCallback(
    (originalName: string) => renameCategory(originalName, defaultCategoryLabel(originalName)),
    [renameCategory],
  );

  const moveCategory = useCallback(
    (category: string, direction: "up" | "down") => {
      setCategoryOrder(moveCategoryInList(orderedCategories, category, direction));
    },
    [orderedCategories],
  );

  const resetCategoriesToDefault = useCallback(() => {
    setCategoryOrder([]);
    setDeletedCategories((prev) => prev.filter((cat) => !isDefaultCategory(cat)));
    toast({
      title: "Categories Reset",
      description: "The built-in categories are back in walk-the-store order",
    });
  }, [toast]);

  const value = useMemo<CustomCategoriesContextType>(
    () => ({
      customCategories,
      defaultCategoryOverrides,
      addCustomCategory,
      removeCategory,
      removeCustomCategory: removeCategory,
      renameCategory,
      addDefaultCategoryOverride: renameCategory,
      removeDefaultCategoryOverride,
      moveCategory,
      resetCategoriesToDefault,
      getAllCategories,
      getCategoryDisplayName,
      resolveCategory,
    }),
    [
      customCategories,
      defaultCategoryOverrides,
      addCustomCategory,
      removeCategory,
      renameCategory,
      removeDefaultCategoryOverride,
      moveCategory,
      resetCategoriesToDefault,
      getAllCategories,
      getCategoryDisplayName,
      resolveCategory,
    ],
  );

  return <CustomCategoriesContext.Provider value={value}>{children}</CustomCategoriesContext.Provider>;
}

export function useCustomCategories() {
  const context = useContext(CustomCategoriesContext);
  if (context === undefined) {
    throw new Error("useCustomCategories must be used within a CustomCategoriesProvider");
  }
  return context;
}
