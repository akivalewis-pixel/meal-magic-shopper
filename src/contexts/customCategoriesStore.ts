import { createContext } from "react";

// Kept in its own file so the context object survives hot updates to the provider:
// re-creating it while the app is open leaves mounted screens without a provider.
export interface CustomCategoriesContextType {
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

export const CustomCategoriesContext = createContext<CustomCategoriesContextType | undefined>(undefined);
