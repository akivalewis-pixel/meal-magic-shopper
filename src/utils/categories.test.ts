import { describe, expect, it } from "vitest";
import {
  buildCategoryList,
  moveCategoryInList,
  resolveCategoryId,
  sortByCategoryOrder,
} from "./categories";

const walkTheStore = ["produce", "deli", "meat", "pantry", "grains", "spices", "dairy", "frozen", "other"];

describe("category order", () => {
  it("starts in walk-the-store order: fresh first, cold items last, then Other", () => {
    expect(buildCategoryList({ customCategories: [], deletedCategories: [], savedOrder: [] })).toEqual(walkTheStore);
  });

  it("puts a newly added category just before Other", () => {
    const list = buildCategoryList({ customCategories: ["Beverages"], deletedCategories: [], savedOrder: [] });
    expect(list.slice(-2)).toEqual(["Beverages", "other"]);
  });

  it("keeps the order the user saved", () => {
    const savedOrder = ["dairy", "produce", "Beverages", "other", "meat", "deli", "pantry", "grains", "spices", "frozen"];
    expect(buildCategoryList({ customCategories: ["Beverages"], deletedCategories: [], savedOrder })).toEqual(savedOrder);
  });

  it("moves a category one step up or down, and stops at the ends", () => {
    expect(moveCategoryInList(["produce", "deli", "meat"], "meat", "up")).toEqual(["produce", "meat", "deli"]);
    expect(moveCategoryInList(["produce", "deli", "meat"], "produce", "down")).toEqual(["deli", "produce", "meat"]);
    expect(moveCategoryInList(["produce", "deli", "meat"], "produce", "up")).toEqual(["produce", "deli", "meat"]);
  });

  it("sorts the categories on a list by the user's order", () => {
    expect(sortByCategoryOrder(["frozen", "other", "produce", "dairy"], walkTheStore)).toEqual([
      "produce", "dairy", "frozen", "other",
    ]);
  });

  it("shows a category it does not know just before Other", () => {
    expect(sortByCategoryOrder(["other", "Pet Care", "produce"], walkTheStore)).toEqual(["produce", "Pet Care", "other"]);
  });
});

describe("deleting a category", () => {
  it("removes any category, built-in or added, from the list", () => {
    const list = buildCategoryList({
      customCategories: ["Beverages"],
      deletedCategories: ["frozen", "Beverages"],
      savedOrder: [],
    });
    expect(list).not.toContain("frozen");
    expect(list).not.toContain("Beverages");
  });

  it("moves the deleted category's items to Other", () => {
    expect(resolveCategoryId("frozen", ["frozen"])).toBe("other");
    expect(resolveCategoryId("produce", ["frozen"])).toBe("produce");
  });

  it("never removes Other", () => {
    expect(buildCategoryList({ customCategories: [], deletedCategories: ["other"], savedOrder: [] })).toContain("other");
  });
});
