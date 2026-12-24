import { GroceryCategory, GroceryItem } from "@/types";

/** One past appearance of an item on a shopping list. */
export interface ItemHistoryRecord {
  name: string;
  category: string;
  store: string;
  created_at: string;
}

export interface FrequentItem {
  name: string;
  category: GroceryCategory;
  /** Store the item was assigned to most often. */
  store: string;
  /** Store the item was assigned to most recently ("Unassigned" when never assigned). */
  lastStore: string;
  frequency: number;
  lastUsed: string;
}

const UNASSIGNED = "Unassigned";
/** Same cap the Frequent Items dialog shows. */
export const FREQUENT_ITEMS_LIMIT = 20;

const isAssigned = (store?: string | null) => !!store && store.trim() !== "" && store !== UNASSIGNED;
const time = (value: string) => new Date(value).getTime() || 0;

/** Items that appeared at least twice, with their usual category and stores. */
export function processFrequentItemsFromData(data: ItemHistoryRecord[]): FrequentItem[] {
  const groups: Record<string, Array<{ category: GroceryCategory; store: string; created_at: string }>> = {};

  data.forEach((item) => {
    const name = item.name.toLowerCase();
    if (!groups[name]) groups[name] = [];
    groups[name].push({
      category: (item.category || "other") as GroceryCategory,
      store: item.store || UNASSIGNED,
      created_at: item.created_at,
    });
  });

  const frequent: FrequentItem[] = [];
  Object.entries(groups).forEach(([name, occurrences]) => {
    if (occurrences.length < 2) return;

    const storeCounts: Record<string, number> = {};
    const categoryCounts: Partial<Record<GroceryCategory, number>> = {};
    occurrences.forEach((occ) => {
      storeCounts[occ.store] = (storeCounts[occ.store] || 0) + 1;
      categoryCounts[occ.category] = (categoryCounts[occ.category] || 0) + 1;
    });

    const newestFirst = [...occurrences].sort((a, b) => time(b.created_at) - time(a.created_at));
    frequent.push({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      category: Object.entries(categoryCounts).sort(([, a], [, b]) => b - a)[0][0] as GroceryCategory,
      store: Object.entries(storeCounts).sort(([, a], [, b]) => b - a)[0][0],
      lastStore: newestFirst.find((occ) => isAssigned(occ.store))?.store ?? UNASSIGNED,
      frequency: occurrences.length,
      lastUsed: newestFirst[0].created_at,
    });
  });

  return frequent;
}

/** Merges this device's history with the account's history, most frequent first. */
export function combineFrequentItems(localItems: FrequentItem[], dbItems: FrequentItem[]): FrequentItem[] {
  const itemMap = new Map<string, FrequentItem>();
  dbItems.forEach((item) => itemMap.set(item.name.toLowerCase(), item));

  localItems.forEach((localItem) => {
    const key = localItem.name.toLowerCase();
    const existing = itemMap.get(key);
    if (!existing) {
      itemMap.set(key, localItem);
      return;
    }
    const localIsNewer = time(localItem.lastUsed) > time(existing.lastUsed);
    const [newer, older] = localIsNewer ? [localItem, existing] : [existing, localItem];
    itemMap.set(key, {
      ...localItem,
      frequency: existing.frequency + localItem.frequency,
      lastUsed: newer.lastUsed,
      lastStore: isAssigned(newer.lastStore) ? newer.lastStore : older.lastStore,
    });
  });

  return Array.from(itemMap.values()).sort((a, b) =>
    b.frequency !== a.frequency ? b.frequency - a.frequency : time(b.lastUsed) - time(a.lastUsed),
  );
}

/** Item name (lower-case) -> the store it was most recently assigned to. */
export function buildLastStoreMap(records: ItemHistoryRecord[]): Map<string, string> {
  const map = new Map<string, string>();
  [...records]
    .sort((a, b) => time(b.created_at) - time(a.created_at))
    .forEach((record) => {
      const key = record.name.trim().toLowerCase();
      if (key && isAssigned(record.store) && !map.has(key)) map.set(key, record.store);
    });
  return map;
}

/** The store an item last went to, if that store still exists; otherwise null. */
export function getLastUsedStore(
  name: string,
  lastStores: Map<string, string>,
  availableStores: string[],
): string | null {
  const store = lastStores.get(name.trim().toLowerCase());
  return store && availableStores.includes(store) ? store : null;
}

/**
 * Weekly basics: the frequent items that are not on the list yet,
 * each placed in the store it was last bought from.
 */
export function selectWeeklyBasics(
  frequentItems: FrequentItem[],
  currentItems: Pick<GroceryItem, "name">[],
  availableStores: string[],
  limit: number = FREQUENT_ITEMS_LIMIT,
): Omit<GroceryItem, "id" | "checked">[] {
  const onList = new Set(currentItems.map((item) => item.name.trim().toLowerCase()));
  return frequentItems
    .slice(0, limit)
    .filter((item) => !onList.has(item.name.trim().toLowerCase()))
    .map((item) => {
      const preferred = isAssigned(item.lastStore) ? item.lastStore : item.store;
      return {
        name: item.name,
        category: item.category,
        store: availableStores.includes(preferred) ? preferred : UNASSIGNED,
        quantity: "",
      };
    });
}
