import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { SimpleListView } from "./SimpleListView";
import { GroceryItem } from "@/types";

// One stable object, like the real context: fresh functions on every call would retrigger effects.
const categories = vi.hoisted(() => ({
  getCategoryDisplayName: (name: string) => name,
  getAllCategories: () => ["produce", "dairy", "other"],
  resolveCategory: (name: string) => (name === "deleted" ? "other" : name),
  customCategories: [],
  defaultCategoryOverrides: {},
  addCustomCategory: () => {},
  addDefaultCategoryOverride: () => {},
}));
vi.mock("@/contexts/CustomCategoriesContext", () => ({ useCustomCategories: () => categories }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));

const item = (name: string, checked: boolean, category = "dairy"): GroceryItem => ({
  id: name,
  name,
  checked,
  category: category as GroceryItem["category"],
  quantity: "1",
  store: "Unassigned",
});

describe("shopping list checked section", () => {
  const renderList = (onToggleItem = vi.fn()) => {
    render(
      <SimpleListView
        items={[item("Milk", false), item("Eggs", true), item("Butter", true)]}
        availableStores={["Unassigned"]}
        onUpdateItem={() => {}}
        onToggleItem={onToggleItem}
        onDeleteItem={() => {}}
        groupByStore={false}
      />,
    );
    return onToggleItem;
  };

  it("collapses checked items into one 'Checked (count)' section, closed by default", () => {
    renderList();
    expect(screen.getByText("Milk")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Checked (2)" })).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Eggs")).not.toBeInTheDocument();
  });

  it("shows the checked items when the section is opened, and lets them be unchecked", () => {
    const onToggleItem = renderList();
    fireEvent.click(screen.getByRole("button", { name: "Checked (2)" }));
    expect(screen.getByText("Eggs")).toBeInTheDocument();
    expect(screen.getByText("Butter")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox", { name: "Uncheck Eggs" }).parentElement!);
    expect(onToggleItem).toHaveBeenCalledWith("Eggs");
  });
});

describe("shopping list category order", () => {
  const renderItems = (items: GroceryItem[]) =>
    render(
      <SimpleListView
        items={items}
        availableStores={["Unassigned"]}
        onUpdateItem={() => {}}
        onToggleItem={() => {}}
        onDeleteItem={() => {}}
        groupByStore={false}
      />,
    );

  it("shows categories in the user's shopping order, not the order items were added", () => {
    renderItems([item("Soap", false, "other"), item("Milk", false, "dairy"), item("Apples", false, "produce")]);
    const headings = screen.getAllByRole("heading", { level: 4 }).map(h => h.textContent);
    expect(headings).toEqual(["produce (1 items)", "dairy (1 items)", "other (1 items)"]);
  });

  it("shows items from a deleted category under Other", () => {
    renderItems([item("Soap", false, "other"), item("Peas", false, "deleted")]);
    const headings = screen.getAllByRole("heading", { level: 4 }).map(h => h.textContent);
    expect(headings).toEqual(["other (2 items)"]);
  });
});
