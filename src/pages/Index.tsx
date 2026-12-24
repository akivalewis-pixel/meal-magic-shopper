
import React, { useState, useRef, useCallback, useMemo } from "react";
import { Header } from "@/components/Header";
import { MealPlanSection } from "@/components/MealPlanSection";
import { ShoppingListContainer } from "@/components/ShoppingList/ShoppingListContainer";
import { WeeklyMealPlansSection } from "@/components/WeeklyMealPlansSection";
import { Footer } from "@/components/Footer";
import { PrintButton } from "@/components/PrintButton";
import { MobileBottomNav, MobileSection } from "@/components/MobileBottomNav";
import { LoadingState } from "@/components/LoadingState";
import { ErrorState } from "@/components/ErrorState";
import { DashboardView } from "@/components/DashboardView";
import { useSupabaseMealPlan } from "@/hooks/useSupabaseMealPlan";
import { useShoppingList } from "@/hooks/useShoppingList";
import { useIsMobile } from "@/hooks/use-mobile";
import { useWebMCP } from "use-webmcp-tool";
import { runWebMCPTool } from "@/lib/webmcp-telemetry";

const Index = () => {
  const isMobile = useIsMobile();
  const [mobileSection, setMobileSection] = useState<MobileSection>("home");
  
  // Section refs for scroll-to on desktop
  const shoppingRef = useRef<HTMLDivElement>(null);
  const mealsRef = useRef<HTMLDivElement>(null);
  
  // Meal plan state and actions with Supabase
  const {
    meals,
    weeklyPlans,
    loading,
    error,
    retry,
    handleEditMeal,
    handleUpdateMeal,
    handleRateMeal,
    handleAddMealToDay,
    handleSaveWeeklyPlan,
    handleLoadWeeklyPlan,
    handleDeleteWeeklyPlan,
    handleResetMealPlan
  } = useSupabaseMealPlan();

  // Shopping list state and actions
  const shoppingList = useShoppingList(meals, []);
  const { 
    groceryItems, 
    archivedItems,
    availableStores,
    updateItem,
    toggleItem,
    archiveItem,
    deleteItem,
    addItem,
    updateStores,
    resetList,
    getCurrentItems, 
    getAvailableStores, 
    loadShoppingList 
  } = shoppingList;

  // Memoized handlers
  const handleSaveWeeklyPlanMemo = useCallback((name: string) => {
    handleSaveWeeklyPlan(name, getCurrentItems, getAvailableStores);
  }, [handleSaveWeeklyPlan, getCurrentItems, getAvailableStores]);

  // Tools an in-browser assistant can call while this page is open.
  // They stay registered across loading so the assistant never holds a stale handle.
  useWebMCP({
    name: "list_planned_meals",
    description: "List the meals in the current weekly meal plan shown in the app, with day and ingredients.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, untrustedContentHint: true },
    execute: () =>
      runWebMCPTool("list_planned_meals", () => {
        if (loading) return "The meal plan is still loading; try again shortly.";
        if (error) throw new Error("The meal plan could not be loaded.");
        const planned = meals.filter((m) => m.day && m.day !== "");
        if (planned.length === 0) return "No meals are planned this week.";
        return planned
          .map((m) => `${m.day}: ${m.title}${m.ingredients.length ? ` (${m.ingredients.join(", ")})` : ""}`)
          .join("\n");
      }),
  });

  useWebMCP({
    name: "list_shopping_items",
    description: "List the items on the current shopping list, marking which are already purchased.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, untrustedContentHint: true },
    execute: () =>
      runWebMCPTool("list_shopping_items", () => {
        if (loading) return "The shopping list is still loading; try again shortly.";
        if (error) throw new Error("The shopping list could not be loaded.");
        if (!groceryItems || groceryItems.length === 0) return "The shopping list is empty.";
        return groceryItems
          .map((i) => `${i.checked ? "[x]" : "[ ]"} ${i.name}${i.quantity ? ` — ${i.quantity}` : ""}${i.store ? ` @ ${i.store}` : ""}`)
          .join("\n");
      }),
  });

  useWebMCP({
    name: "add_shopping_item",
    description: "Add an item to the current shopping list.",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string", description: "Item name, e.g. 'Milk'." },
        quantity: { type: "string", description: "Optional quantity, e.g. '2 gallons'. Defaults to '1'." },
      },
      required: ["name"],
      additionalProperties: false,
    },
    annotations: { untrustedContentHint: true },
    execute: ({ name, quantity }: { name: string; quantity?: string }) =>
      runWebMCPTool("add_shopping_item", () => {
        if (loading) throw new Error("The shopping list is still loading; try again shortly.");
        if (error) throw new Error("The shopping list could not be loaded.");
        if (typeof name !== "string" || !name.trim()) throw new Error("name is required.");
        if (quantity !== undefined && typeof quantity !== "string") throw new Error("quantity must be text.");
        addItem({ name: name.trim(), quantity: quantity?.trim() || "1", category: "other", store: "Unassigned" });
        return `Added "${name.trim()}" to the shopping list.`;
      }),
  });

  if (loading) {
    return <LoadingState />;
  }

  if (error) {
    return <ErrorState error={error} onRetry={retry} />;
  }

  // Determine what to show based on mobile section
  const showDashboard = isMobile && mobileSection === "home";
  const showMealPlan = !isMobile || mobileSection === "meals";
  const showShopping = !isMobile || mobileSection === "shopping";
  const showWeeklyPlans = !isMobile || mobileSection === "meals";

  const mealsWithDays = meals.filter(m => m.day && m.day !== "").length;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Skip to main content for accessibility */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-primary focus:text-primary-foreground focus:rounded-md"
      >
        Skip to main content
      </a>

      <Header />
      
      <main id="main-content" className={`flex-1 ${isMobile ? "pb-20" : ""}`} role="main" aria-label="Meal planning content">
        <div className="container mx-auto px-4 py-2 sm:py-4 flex justify-end">
          <PrintButton 
            meals={meals} 
            groceryItems={groceryItems} 
            getCurrentItems={getCurrentItems}
          />
        </div>

        {/* Dashboard View - Mobile Home Tab Only */}
        {showDashboard && (
          <DashboardView
            mealsCount={mealsWithDays}
            groceryCount={groceryItems?.filter(i => !i.checked)?.length || 0}
            weeklyPlansCount={weeklyPlans?.length || 0}
            onNavigate={(section) => setMobileSection(section as MobileSection)}
          />
        )}
        
        {/* Meal Plan Section */}
        {showMealPlan && (
          <div ref={mealsRef}>
            <MealPlanSection 
              meals={meals} 
              weeklyPlans={weeklyPlans}
              onEditMeal={handleEditMeal}
              onUpdateMeal={handleUpdateMeal}
              onRateMeal={handleRateMeal}
              onAddMealToDay={handleAddMealToDay}
              onResetMealPlan={handleResetMealPlan}
              onSaveCurrentPlan={handleSaveWeeklyPlanMemo}
            />
          </div>
        )}
        
        {/* Shopping List */}
        {showShopping && (
          <div ref={shoppingRef}>
            <ShoppingListContainer 
              meals={meals}
              pantryItems={[]}
              groceryItems={groceryItems}
              archivedItems={archivedItems}
              availableStores={availableStores}
              updateItem={updateItem}
              toggleItem={toggleItem}
              archiveItem={archiveItem}
              deleteItem={deleteItem}
              addItem={addItem}
              updateStores={updateStores}
              resetList={resetList}
              getCurrentItems={getCurrentItems}
            />
          </div>
        )}
        
        {/* Weekly Plans */}
        {showWeeklyPlans && (
          <WeeklyMealPlansSection
            weeklyPlans={weeklyPlans}
            currentMeals={meals}
            onSaveCurrentPlan={handleSaveWeeklyPlanMemo}
            onLoadPlan={handleLoadWeeklyPlan}
            onDeletePlan={handleDeleteWeeklyPlan}
            onAddMealToCurrentPlan={handleAddMealToDay}
          />
        )}
      </main>
      
      {!isMobile && <Footer />}
      
      {isMobile && (
        <MobileBottomNav 
          activeSection={mobileSection} 
          onSectionChange={setMobileSection} 
        />
      )}
    </div>
  );
};

export default Index;
