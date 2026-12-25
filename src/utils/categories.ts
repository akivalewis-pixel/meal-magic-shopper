// Shopping-list categories: the built-in "walk the store" order and the pure rules
// for the user's own list (add, delete, reorder). State lives in CustomCategoriesContext.

/** Items whose category was deleted, or that have none, are shown here. It cannot be deleted. */
export const FALLBACK_CATEGORY = "other";

/** Built-in categories in the order a typical store is walked: fresh first, cold last. */
export const DEFAULT_CATEGORIES: { value: string; label: string }[] = [
  { value: "produce", label: "Produce" },
  { value: "deli", label: "Deli & Bakery" },
  { value: "meat", label: "Meat & Seafood" },
  { value: "pantry", label: "Pantry" },
  { value: "grains", label: "Grains & Pasta" },
  { value: "spices", label: "Spices & Baking" },
  { value: "dairy", label: "Dairy & Eggs" },
  { value: "frozen", label: "Frozen" },
  { value: FALLBACK_CATEGORY, label: "Other" },
];

export const DEFAULT_CATEGORY_IDS = DEFAULT_CATEGORIES.map((c) => c.value);

export const isDefaultCategory = (id: string) => DEFAULT_CATEGORY_IDS.includes(id);

export const defaultCategoryLabel = (id: string): string =>
  DEFAULT_CATEGORIES.find((c) => c.value === id)?.label ??
  id.charAt(0).toUpperCase() + id.slice(1);

interface CategoryListInput {
  customCategories: string[];
  deletedCategories: string[];
  /** The user's saved order; empty until they reorder something. */
  savedOrder: string[];
}

/**
 * The user's categories in shopping order. Categories missing from the saved order
 * (a new one, or a built-in added by an update) go just before "Other".
 */
export const buildCategoryList = ({
  customCategories,
  deletedCategories,
  savedOrder,
}: CategoryListInput): string[] => {
  const existing = [...DEFAULT_CATEGORY_IDS, ...customCategories].filter(
    (id, index, all) =>
      all.indexOf(id) === index &&
      (id === FALLBACK_CATEGORY || !deletedCategories.includes(id)),
  );
  const ordered = savedOrder.filter(
    (id, index, all) => existing.includes(id) && all.indexOf(id) === index,
  );
  const missing = existing.filter((id) => !ordered.includes(id) && id !== FALLBACK_CATEGORY);
  if (!ordered.includes(FALLBACK_CATEGORY)) {
    return [...ordered, ...missing, FALLBACK_CATEGORY];
  }
  const fallbackIndex = ordered.indexOf(FALLBACK_CATEGORY);
  return [...ordered.slice(0, fallbackIndex), ...missing, ...ordered.slice(fallbackIndex)];
};

/** Move one category a step earlier or later in the list. */
export const moveCategoryInList = (
  list: string[],
  id: string,
  direction: "up" | "down",
): string[] => {
  const from = list.indexOf(id);
  const to = direction === "up" ? from - 1 : from + 1;
  if (from === -1 || to < 0 || to >= list.length) return list;
  const next = [...list];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
};

/** The category an item is shown under: a deleted or missing one falls back to "Other". */
export const resolveCategoryId = (
  category: string | null | undefined,
  deletedCategories: string[],
): string =>
  !category || deletedCategories.includes(category) ? FALLBACK_CATEGORY : category;

/**
 * Sort category ids by the user's shopping order. Ids that are not in the list
 * (for example from another device) go alphabetically just before "Other".
 */
export const sortByCategoryOrder = (ids: string[], orderedList: string[]): string[] => {
  const rank = (id: string) => {
    const index = orderedList.indexOf(id);
    if (index !== -1) return index * 2;
    const fallbackIndex = orderedList.indexOf(FALLBACK_CATEGORY);
    return (fallbackIndex === -1 ? orderedList.length : fallbackIndex) * 2 - 1;
  };
  return [...ids].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
};
