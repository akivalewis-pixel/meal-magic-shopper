import { describe, expect, it } from "vitest";
import { determineCategory } from "./groceryUtils";

describe("store section for a recipe ingredient", () => {
  it.each([
    ["cilantro", "produce"],
    ["olive oil", "pantry"],
    ["chicken thighs", "meat"],
    ["Greek yogurt", "dairy"],
    ["bell peppers", "produce"],
    ["black pepper", "spices"],
    ["salt and pepper", "spices"],
    ["garlic cloves", "produce"],
    ["garlic powder", "spices"],
    ["eggs", "dairy"],
    ["eggplant", "produce"],
    ["peanut butter", "pantry"],
    ["butter", "dairy"],
    ["chicken broth", "pantry"],
    ["tomato sauce", "pantry"],
    ["tomatoes", "produce"],
    ["pecans", "pantry"],
    ["sourdough bread", "deli"],
    ["hot dog buns", "deli"],
    ["spaghetti", "grains"],
    ["egg noodles", "grains"],
    ["ice cream", "frozen"],
    ["frozen peas", "frozen"],
    ["canned corn", "pantry"],
    ["dried basil", "spices"],
    ["ground ginger", "spices"],
    ["ground beef", "meat"],
    ["all-purpose flour", "spices"],
    ["salmon fillets", "meat"],
    ["paper towels", "other"],
  ])("puts %s in %s", (ingredient, category) => {
    expect(determineCategory(ingredient)).toBe(category);
  });
});
