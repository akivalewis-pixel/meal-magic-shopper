import React, { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Zap } from "lucide-react";
import { Meal, WeeklyMealPlan } from "@/types";
import { daysOfWeek } from "@/utils/constants";
import { getQuickAddFavorites } from "@/utils/mealUtils";
import { v4 as uuidv4 } from "uuid";

interface QuickAddFavoritesProps {
  meals: Meal[];
  weeklyPlans: WeeklyMealPlan[];
  onAddMealToDay: (meal: Meal, day: string) => void;
}

export const QuickAddFavorites = ({ meals, weeklyPlans, onAddMealToDay }: QuickAddFavoritesProps) => {
  const [openTitle, setOpenTitle] = useState<string | null>(null);
  const favorites = useMemo(() => getQuickAddFavorites(weeklyPlans, meals), [weeklyPlans, meals]);

  const mealsOnDay = (day: string) => meals.filter((m) => m.day === day).length;

  const handlePickDay = (meal: Meal, count: number, day: string) => {
    // A meal from a past plan becomes a fresh copy, so it can sit on several days;
    // a saved meal that is not on a day is simply moved onto the chosen one.
    const id = count > 0 ? uuidv4() : meal.id;
    onAddMealToDay({ ...meal, id, day }, day);
    setOpenTitle(null);
  };

  return (
    <div className="mb-4" aria-label="Quick-Add Favorites">
      <h3 className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground mb-2">
        <Zap className="h-4 w-4" />
        Quick-Add Favorites
      </h3>

      {favorites.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Save a weekly plan and your most-used meals will appear here.
        </p>
      ) : (
        <div className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1">
          {favorites.map(({ meal, count }) => (
            <Popover
              key={meal.title}
              open={openTitle === meal.title}
              onOpenChange={(open) => setOpenTitle(open ? meal.title : null)}
            >
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-11 md:h-9 rounded-full flex-shrink-0 max-w-[200px]"
                  title={meal.title}
                >
                  <span className="truncate">{meal.title}</span>
                  {count > 1 && (
                    <span className="ml-1.5 text-xs text-muted-foreground flex-shrink-0">{count}×</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-48 p-2">
                <p className="px-2 pb-1 text-xs font-medium text-muted-foreground">Add to which day?</p>
                <div className="flex flex-col">
                  {daysOfWeek.map((day) => {
                    const planned = mealsOnDay(day);
                    return (
                      <Button
                        key={day}
                        variant="ghost"
                        size="sm"
                        className="h-11 md:h-9 justify-between font-normal"
                        onClick={() => handlePickDay(meal, count, day)}
                      >
                        {day}
                        {planned > 0 && (
                          <span className="text-xs text-muted-foreground">
                            {planned} planned
                          </span>
                        )}
                      </Button>
                    );
                  })}
                </div>
              </PopoverContent>
            </Popover>
          ))}
        </div>
      )}
    </div>
  );
};
