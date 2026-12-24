import { describe, expect, it } from "vitest";
import {
  buildLastStoreMap,
  getLastUsedStore,
  processFrequentItemsFromData,
  selectWeeklyBasics,
} from "./itemHistory";

const rec = (name: string, store: string, created_at: string, category = "dairy") => ({
  name,
  store,
  created_at,
  category,
});

describe("weekly basics", () => {
  const history = [
    rec("Milk", "Costco", "2026-01-01T00:00:00Z"),
    rec("Milk", "Costco", "2026-02-01T00:00:00Z"),
    rec("Milk", "Trader Joe's", "2026-03-01T00:00:00Z"),
    rec("Eggs", "Costco", "2026-01-01T00:00:00Z"),
    rec("Eggs", "Costco", "2026-02-01T00:00:00Z"),
    rec("Saffron", "Costco", "2026-02-01T00:00:00Z"),
  ];
  const stores = ["Unassigned", "Costco", "Trader Joe's"];

  it("adds frequent items that are not already on the list", () => {
    const frequent = processFrequentItemsFromData(history);
    const basics = selectWeeklyBasics(frequent, [{ name: "eggs" }], stores);
    expect(basics.map((b) => b.name)).toEqual(["Milk"]);
  });

  it("places each item in its last-used store, not its most common one", () => {
    const frequent = processFrequentItemsFromData(history);
    const basics = selectWeeklyBasics(frequent, [], stores);
    expect(basics.find((b) => b.name === "Milk")?.store).toBe("Trader Joe's");
    expect(basics.find((b) => b.name === "Eggs")?.store).toBe("Costco");
  });

  it("falls back to Unassigned when the last-used store no longer exists", () => {
    const frequent = processFrequentItemsFromData(history);
    const basics = selectWeeklyBasics(frequent, [], ["Unassigned", "Costco"]);
    expect(basics.find((b) => b.name === "Milk")?.store).toBe("Unassigned");
  });
});

describe("default store memory", () => {
  const stores = ["Unassigned", "Costco", "Safeway"];
  const lastStores = buildLastStoreMap([
    rec("Bread", "Costco", "2026-01-01T00:00:00Z"),
    rec("bread", "Safeway", "2026-04-01T00:00:00Z"),
    rec("Bread", "Unassigned", "2026-05-01T00:00:00Z"),
  ]);

  it("suggests the most recently assigned store, ignoring case and unassigned entries", () => {
    expect(getLastUsedStore(" BREAD ", lastStores, stores)).toBe("Safeway");
  });

  it("suggests nothing for an item with no history", () => {
    expect(getLastUsedStore("Kale", lastStores, stores)).toBeNull();
  });
});
