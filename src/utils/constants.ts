
// Constants used across the application
import { DietaryPreference, GroceryCategory } from "@/types";
import { DEFAULT_CATEGORIES } from "./categories";

export const daysOfWeek = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday"
];

export const dietaryOptions: { label: string; value: DietaryPreference }[] = [
  { label: "None", value: "none" },
  { label: "Vegetarian", value: "vegetarian" },
  { label: "Vegan", value: "vegan" },
  { label: "Kosher", value: "kosher" },
  { label: "Halal", value: "halal" },
  { label: "Gluten-Free", value: "gluten-free" },
  { label: "Dairy-Free", value: "dairy-free" },
  { label: "Nut-Free", value: "nut-free" },
];

export const groceryCategories = DEFAULT_CATEGORIES as { label: string; value: GroceryCategory }[];

export const departments = [
  "Produce",
  "Dairy",
  "Meat & Seafood",
  "Bakery",
  "Frozen Foods",
  "Canned Goods",
  "Dry Goods",
  "Beverages",
  "Snacks",
  "International",
  "Health & Beauty",
  "Household",
  "Other"
];
