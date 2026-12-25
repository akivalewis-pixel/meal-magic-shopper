import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { CustomCategoriesProvider, useCustomCategories } from "@/contexts/CustomCategoriesContext";
import { CategoryManagementDialog } from "./CategoryManagementDialog";

// Stands in for any other part of the app that lists categories, such as the add-item form.
const ElsewhereInTheApp = () => {
  const { getAllCategories, getCategoryDisplayName } = useCustomCategories();
  return <p data-testid="elsewhere">{getAllCategories().map(getCategoryDisplayName).join(" > ")}</p>;
};

const renderDialog = () =>
  render(
    <CustomCategoriesProvider>
      <ElsewhereInTheApp />
      <CategoryManagementDialog open onOpenChange={() => {}} />
    </CustomCategoriesProvider>,
  );

const elsewhere = () => screen.getByTestId("elsewhere").textContent;
const button = (name: string) => screen.getByRole("button", { name });

describe("managing categories", () => {
  beforeEach(() => localStorage.clear());

  it("starts in walk-the-store order", () => {
    renderDialog();
    expect(elsewhere()).toBe(
      "Produce > Deli & Bakery > Meat & Seafood > Pantry > Grains & Pasta > Spices & Baking > Dairy & Eggs > Frozen > Other",
    );
  });

  it("adds a category and shows it everywhere", () => {
    renderDialog();
    fireEvent.change(screen.getByLabelText("Add New Category"), { target: { value: "Beverages" } });
    fireEvent.click(button("Add category"));
    expect(elsewhere()).toContain("Frozen > Beverages > Other");
  });

  it("renames any category, built-in ones included", () => {
    renderDialog();
    fireEvent.click(button("Rename Produce"));
    fireEvent.change(screen.getByLabelText("New name for Produce"), { target: { value: "Fruits & Veggies" } });
    fireEvent.click(button("Save name"));
    expect(elsewhere()).toMatch(/^Fruits & Veggies > Deli & Bakery/);
  });

  it("deletes a built-in category but never Other", () => {
    renderDialog();
    fireEvent.click(button("Delete Frozen"));
    expect(elsewhere()).not.toContain("Frozen");
    expect(screen.queryByRole("button", { name: "Delete Other" })).not.toBeInTheDocument();
  });

  it("reorders categories and remembers the order", () => {
    const { unmount } = renderDialog();
    fireEvent.click(button("Move Dairy & Eggs up"));
    expect(elsewhere()).toContain("Grains & Pasta > Dairy & Eggs > Spices & Baking > Frozen");
    unmount();
    renderDialog();
    expect(elsewhere()).toContain("Grains & Pasta > Dairy & Eggs > Spices & Baking > Frozen");
    const rows = within(screen.getByRole("list", { name: "Categories in shopping order" })).getAllByRole("listitem");
    expect(rows[5]).toHaveTextContent("Dairy & Eggs");
  });
});
