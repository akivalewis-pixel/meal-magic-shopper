import { describe, expect, it } from "vitest";
import { getQuickAddFavorites } from "./mealUtils";
import { Meal, WeeklyMealPlan } from "@/types";

const meal = (title: string, day = "Monday"): Meal => ({
  id: `${title}-${day}-${Math.random()}`,
  title,
  day,
  ingredients: [],
  dietaryPreferences: [],
});

const plan = (titles: string[]): WeeklyMealPlan =>
  ({ id: Math.random().toString(), name: "Week", meals: titles.map((t) => meal(t)) }) as unknown as WeeklyMealPlan;

describe("Quick-Add Favorites", () => {
  it("shows the most frequently used meals first", () => {
    const plans = [plan(["Tacos", "Pasta"]), plan(["Tacos", "Curry"]), plan(["Tacos", "Pasta"])];
    const favorites = getQuickAddFavorites(plans, []);
    expect(favorites.map((f) => f.meal.title)).toEqual(["Tacos", "Pasta", "Curry"]);
    expect(favorites[0].count).toBe(3);
  });

  it("shows at most 8 meals", () => {
    const titles = Array.from({ length: 12 }, (_, i) => `Meal ${i}`);
    expect(getQuickAddFavorites([plan(titles)], [])).toHaveLength(8);
  });

  it("tops up with saved meals that are not on a day, without duplicates", () => {
    const favorites = getQuickAddFavorites(
      [plan(["Tacos"])],
      [meal("tacos", ""), meal("Soup", ""), meal("Stew", "Friday")],
    );
    expect(favorites.map((f) => f.meal.title)).toEqual(["Tacos", "Soup"]);
  });
});
