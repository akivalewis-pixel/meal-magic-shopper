import { supabase } from "@/integrations/supabase/client";
import { GroceryItem } from "@/types";
import {
  FrequentItem,
  ItemHistoryRecord,
  buildLastStoreMap,
  combineFrequentItems,
  processFrequentItemsFromData,
} from "./itemHistory";

/** History kept on this device: archived items plus the current list. */
export function getLocalHistoryRecords(): ItemHistoryRecord[] {
  try {
    const archived: GroceryItem[] = JSON.parse(localStorage.getItem("shoppingList_archived") || "[]");
    const allItems: GroceryItem[] = JSON.parse(localStorage.getItem("shoppingList_allItems") || "[]");
    return [...archived, ...allItems].map((item) => ({
      name: item.name,
      category: item.category,
      store: item.store || "Unassigned",
      created_at: item.__updateTimestamp
        ? new Date(item.__updateTimestamp).toISOString()
        : new Date().toISOString(),
    }));
  } catch {
    return [];
  }
}

/** The signed-in user's shopping history from the last six months. */
export async function fetchDbHistoryRecords(): Promise<ItemHistoryRecord[]> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return [];

  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

  const { data, error } = await supabase
    .from("shopping_list_items")
    .select("name, category, store, created_at")
    .eq("user_id", auth.user.id)
    .gte("created_at", sixMonthsAgo.toISOString())
    .order("created_at", { ascending: false });

  if (error || !data) return [];
  return data as ItemHistoryRecord[];
}

/** Frequent items (most frequent first) — the single source for the dialog and Weekly Basics. */
export async function loadFrequentItems(): Promise<FrequentItem[]> {
  const local = processFrequentItemsFromData(getLocalHistoryRecords());
  const db = processFrequentItemsFromData(await fetchDbHistoryRecords());
  return combineFrequentItems(local, db);
}

/** Item name -> last-used store, from the same history. */
export async function loadLastStoreMap(): Promise<Map<string, string>> {
  const dbRecords = await fetchDbHistoryRecords();
  return buildLastStoreMap([...getLocalHistoryRecords(), ...dbRecords]);
}
