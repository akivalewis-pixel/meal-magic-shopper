
import React, { useCallback } from "react";
import { GroceryItem, Meal } from "@/types";
import { ShoppingListHeaderActions } from "./ShoppingListHeaderActions";
import { ShoppingListSearchAndFilters } from "./ShoppingListSearchAndFilters";
import { ShoppingListContent } from "./ShoppingListContent";
import { ShoppingListUndoActions } from "./ShoppingListUndoActions";
import { ShoppingListDialogs } from "./ShoppingListDialogs";
import { ShoppingListViewState } from "./ShoppingListState";
import { useIsMobile } from "@/hooks/use-mobile";

interface ShoppingListLayoutProps {
  state: ShoppingListViewState;
  actions: {
    setViewMode: (mode: "list" | "board") => void;
    setGroupByStore: (value: boolean) => void;
    setSearchTerm: (value: string) => void;
    setSelectedStore: (value: string) => void;
    setIsEditingStores: (value: boolean) => void;
    setIsAddingItem: (value: boolean) => void;
  };
  filteredItems: GroceryItem[];
  availableStores: string[];
  archivedItems: GroceryItem[];
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onUpdateItem: (item: GroceryItem) => void;
  onRemoveItem: (id: string) => void;
  onDeleteItem: (id: string) => void;
  onSaveStores: (stores: string[]) => void;
  onAddItem: (item: GroceryItem) => void;
  onAddItems?: (items: Omit<GroceryItem, 'id' | 'checked'>[]) => void;
  onReset: () => void;
  getCurrentItems: () => GroceryItem[];
  meals?: Meal[];
}

export const ShoppingListLayout = ({
  state,
  actions,
  filteredItems,
  availableStores,
  archivedItems,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onUpdateItem,
  onRemoveItem,
  onDeleteItem,
  onSaveStores,
  onAddItem,
  onAddItems,
  onReset,
  getCurrentItems,
  meals = []
}: ShoppingListLayoutProps) => {
  const isMobile = useIsMobile();

  const handleAddStore = useCallback((newStore: string) => {
    if (!availableStores.includes(newStore)) {
      onSaveStores([...availableStores, newStore]);
    }
  }, [availableStores, onSaveStores]);
  return (
    <section className="py-4 sm:py-8 bg-gray-50">
      <div className="container mx-auto px-2 sm:px-4">
        <div className={`flex ${isMobile ? 'flex-col gap-2' : 'items-center justify-between'} mb-3`}>
          <h2 className="text-xl sm:text-2xl font-bold text-foreground">Shopping List</h2>
          
          <div className="flex flex-wrap items-center gap-2">
            <ShoppingListUndoActions
              canUndo={canUndo}
              canRedo={canRedo}
              onUndo={onUndo}
              onRedo={onRedo}
            />

            <ShoppingListHeaderActions
              viewMode="list"
              onViewModeChange={actions.setViewMode}
              onManageStores={() => actions.setIsEditingStores(true)}
              onAddItem={() => actions.setIsAddingItem(true)}
              onReset={onReset}
              onAddItems={onAddItems}
              groceryItems={getCurrentItems()}
              availableStores={availableStores}
              meals={meals}
            />
          </div>
        </div>

        <ShoppingListSearchAndFilters
          searchTerm={state.searchTerm}
          onSearchChange={actions.setSearchTerm}
          selectedStore={state.selectedStore}
          onStoreChange={actions.setSelectedStore}
          availableStores={availableStores}
          viewMode="list"
          groupByStore={state.groupByStore}
          onGroupByStoreChange={actions.setGroupByStore}
        />

        <div className="bg-white rounded-lg shadow p-2 sm:p-4">
          <ShoppingListContent
            filteredItems={filteredItems}
            searchTerm={state.searchTerm}
            selectedStore={state.selectedStore}
            viewMode="list"
            groupByStore={state.groupByStore}
            availableStores={availableStores}
            onUpdateItem={onUpdateItem}
            onRemoveItem={onRemoveItem}
            onDeleteItem={onDeleteItem}
            onAddStore={handleAddStore}
          />
        </div>

        <ShoppingListDialogs
          isEditingStores={state.isEditingStores}
          setIsEditingStores={actions.setIsEditingStores}
          isAddingItem={state.isAddingItem}
          setIsAddingItem={actions.setIsAddingItem}
          availableStores={availableStores}
          onSaveStores={onSaveStores}
          onAddItem={onAddItem}
          archivedItems={archivedItems}
          getCurrentItems={getCurrentItems}
        />
      </div>
    </section>
  );
};
