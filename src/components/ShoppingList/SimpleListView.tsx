
import React, { useMemo, useCallback, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { GroceryItem } from "@/types";
import { ItemRow } from "./ItemRow";
import { CategoryHeader } from "./CategoryHeader";
import { useCustomCategories } from "@/contexts/CustomCategoriesContext";
import { useIsMobile } from "@/hooks/use-mobile";
import { sortByCategoryOrder } from "@/utils/categories";

interface SimpleListViewProps {
  items: GroceryItem[];
  availableStores: string[];
  onUpdateItem: (item: GroceryItem) => void;
  onToggleItem: (id: string) => void;
  onDeleteItem: (id: string) => void;
  groupByStore: boolean;
  customCategoryNames?: Record<string, string>;
  onCategoryNameChange?: (oldName: string, newName: string) => void;
  onAddStore?: (store: string) => void;
}

export const SimpleListView = React.memo(({
  items,
  availableStores,
  onUpdateItem,
  onToggleItem,
  onDeleteItem,
  groupByStore,
  customCategoryNames = {},
  onCategoryNameChange,
  onAddStore
}: SimpleListViewProps) => {
  const isMobile = useIsMobile();
  const { getCategoryDisplayName, getAllCategories, resolveCategory } = useCustomCategories();
  const categoryOrder = getAllCategories();
  
  // Unchecked items make up the main list; checked ones collapse into one section at the bottom
  const activeItems = items.filter(item => !item.checked);
  const checkedItems = useMemo(
    () => items.filter(item => item.checked).sort((a, b) => a.name.localeCompare(b.name)),
    [items]
  );
  const [showChecked, setShowChecked] = useState(false);
  console.log("SimpleListView: Displaying", activeItems.length, "active items out of", items.length, "total items");

  // Function to get the display category name using the unified system
  const getDisplayCategoryName = useCallback((categoryName: string): string => {
    console.log("SimpleListView: Getting display name for category:", categoryName, "Custom names:", customCategoryNames);
    
    // Use the unified getCategoryDisplayName from useCustomCategories
    const displayName = getCategoryDisplayName(categoryName);
    console.log("SimpleListView: Using unified display name:", displayName);
    return displayName;
  }, [customCategoryNames, getCategoryDisplayName]);

  // Optimized grouping with stable keys and memoization
  const groupedItems = useMemo(() => {
    console.log("SimpleListView: Grouping items", { groupByStore, itemCount: activeItems.length });
    console.log("SimpleListView: Custom category names:", customCategoryNames);
    
    const currentGrouping: Record<string, Record<string, GroceryItem[]>> = {};
    
    if (groupByStore) {
      activeItems.forEach(item => {
        const store = item.store || "Unassigned";
        const category = resolveCategory(item.category);
        
        if (!currentGrouping[store]) {
          currentGrouping[store] = {};
        }
        if (!currentGrouping[store][category]) {
          currentGrouping[store][category] = [];
        }
        currentGrouping[store][category].push(item);
      });
      
      // Sort items within each category by name
      Object.keys(currentGrouping).forEach(store => {
        Object.keys(currentGrouping[store]).forEach(category => {
          currentGrouping[store][category].sort((a, b) => a.name.localeCompare(b.name));
        });
      });
      
      console.log("SimpleListView: Grouped by store", Object.keys(currentGrouping));
    } else {
      // Group by category only
      const categoryGrouping: Record<string, GroceryItem[]> = {};
      activeItems.forEach(item => {
        const category = resolveCategory(item.category);
        if (!categoryGrouping[category]) {
          categoryGrouping[category] = [];
        }
        categoryGrouping[category].push(item);
      });
      
      // Sort items within each category by name
      Object.keys(categoryGrouping).forEach(category => {
        categoryGrouping[category].sort((a, b) => a.name.localeCompare(b.name));
      });
      
      currentGrouping["All Items"] = categoryGrouping;
    }
    
    return currentGrouping;
  }, [activeItems, groupByStore, customCategoryNames, resolveCategory]);

  const checkedSection = checkedItems.length > 0 && (
    <div className="border-t border-border pt-2">
      <button
        type="button"
        onClick={() => setShowChecked(open => !open)}
        aria-expanded={showChecked}
        className="flex min-h-[44px] w-full items-center gap-2 rounded-md px-2 text-left font-semibold text-muted-foreground hover:bg-muted/50"
      >
        {showChecked ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        Checked ({checkedItems.length})
      </button>
      {showChecked && (
        <ul>
          {checkedItems.map(item => (
            <ItemRow
              key={`${item.id}-checked`}
              item={item}
              onUpdateItem={onUpdateItem}
              onToggleItem={onToggleItem}
              onDeleteItem={onDeleteItem}
              availableStores={availableStores}
              onAddStore={onAddStore}
            />
          ))}
        </ul>
      )}
    </div>
  );

  if (activeItems.length === 0) {
    return (
      <div className="space-y-4">
        <div className="text-center py-10 text-gray-500">
          <p>{checkedItems.length > 0 ? "Everything is checked off" : "No active items in your shopping list"}</p>
        </div>
        {checkedSection}
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {Object.entries(groupedItems).map(([storeName, storeCategories]) => (
        <div key={storeName} className={isMobile ? "pb-2" : ""}>
          {groupByStore && (
            <h3 className="text-lg font-semibold mb-3 pb-1 border-b border-gray-200 text-left">
              {storeName} ({Object.values(storeCategories).flat().length} items)
            </h3>
          )}
          
          {sortByCategoryOrder(Object.keys(storeCategories), categoryOrder).map(categoryName => {
            const categoryItems = storeCategories[categoryName];
            return (
            <div key={`${storeName}-${categoryName}`} className="mb-3 sm:mb-4">
              <CategoryHeader
                categoryName={getDisplayCategoryName(categoryName)}
                originalCategoryName={categoryName}
                customCategoryNames={customCategoryNames}
                onCategoryNameChange={onCategoryNameChange}
                itemCount={categoryItems.length}
              />
              <ul>
                {categoryItems.map(item => (
                <ItemRow
                  key={`${item.id}-${item.category}-${item.store}-${item.__updateTimestamp || 0}`}
                  item={item}
                  onUpdateItem={onUpdateItem}
                  onToggleItem={onToggleItem}
                  onDeleteItem={onDeleteItem}
                  availableStores={availableStores}
                  onAddStore={onAddStore}
                />
                ))}
              </ul>
            </div>
            );
          })}
        </div>
      ))}
      {checkedSection}
    </div>
  );
});

SimpleListView.displayName = 'SimpleListView';
