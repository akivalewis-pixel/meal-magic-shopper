
import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Plus,
  RefreshCw,
  Store,
  Tags,
  History,
  ListPlus,
  Loader2,
  MoreHorizontal,
  Printer,
  Share2,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CategoryManagementDialog } from "./CategoryManagementDialog";
import { FrequentItemsDialog } from "./FrequentItemsDialog";
import { ShareDialog, generateShoppingListContent } from "@/components/Share";
import { usePrintLogic } from "@/components/Print/usePrintLogic";
import { useWeeklyBasics } from "@/hooks/useWeeklyBasics";
import { GroceryItem, Meal } from "@/types";
import { useCustomCategories } from "@/contexts/CustomCategoriesContext";
import { sortByCategoryOrder } from "@/utils/categories";

interface ShoppingListHeaderActionsProps {
  viewMode: "list" | "board";
  onViewModeChange: (mode: "list" | "board") => void;
  onManageStores: () => void;
  onAddItem: () => void;
  onReset: () => void;
  onAddItems?: (items: Omit<GroceryItem, 'id' | 'checked'>[]) => void;
  groceryItems?: GroceryItem[];
  availableStores?: string[];
  meals?: Meal[];
}

// 44px tall on phones for easy tapping, compact on larger screens.
const touchSize = "h-11 md:h-9";
const menuItemSize = "min-h-11 md:min-h-0";

export const ShoppingListHeaderActions = ({
  onManageStores,
  onAddItem,
  onReset,
  onAddItems,
  groceryItems = [],
  availableStores = [],
  meals = []
}: ShoppingListHeaderActionsProps) => {
  const [isCategoryDialogOpen, setIsCategoryDialogOpen] = useState(false);
  const [showFrequentItems, setShowFrequentItems] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const { handlePrint } = usePrintLogic();
  const { getAllCategories, getCategoryDisplayName, resolveCategory } = useCustomCategories();

  // Printing and sharing follow the same category order and names as the list on screen.
  const itemsForOutput = (items: GroceryItem[]) => {
    const order = getAllCategories();
    return sortByCategoryOrder(
      [...new Set(items.map(item => resolveCategory(item.category)))],
      order
    ).flatMap(category =>
      items
        .filter(item => resolveCategory(item.category) === category)
        .map(item => ({ ...item, category: getCategoryDisplayName(category) as GroceryItem["category"] }))
    );
  };
  const { addWeeklyBasics, loading: addingBasics } = useWeeklyBasics({
    currentItems: groceryItems,
    availableStores,
    onAddItems,
  });

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {onAddItems && (
          <Button
            size="sm"
            onClick={addWeeklyBasics}
            disabled={addingBasics}
            className={`${touchSize} flex items-center gap-1.5`}
          >
            {addingBasics ? <Loader2 className="h-4 w-4 animate-spin" /> : <ListPlus className="h-4 w-4" />}
            Add Weekly Basics
          </Button>
        )}

        <Button
          variant="outline"
          size="sm"
          onClick={onAddItem}
          aria-label="Add Item"
          className={`${touchSize} min-w-11 md:min-w-0 flex items-center gap-1`}
        >
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">Add Item</span>
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={onReset}
          aria-label="Reset list"
          className={`${touchSize} min-w-11 md:min-w-0 flex items-center gap-1 text-red-600 hover:text-red-700`}
        >
          <RefreshCw className="h-4 w-4" />
          <span className="hidden sm:inline">Reset</span>
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              aria-label="More actions"
              className={`${touchSize} min-w-11 md:min-w-0`}
            >
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            {onAddItems && (
              <DropdownMenuItem className={menuItemSize} onClick={() => setShowFrequentItems(true)}>
                <History className="h-4 w-4 mr-2" />
                Add Frequent Items
              </DropdownMenuItem>
            )}
            <DropdownMenuItem
              className={menuItemSize}
              onClick={() => handlePrint(meals, groceryItems, () => groceryItems, itemsForOutput)}
            >
              <Printer className="h-4 w-4 mr-2" />
              Print
            </DropdownMenuItem>
            <DropdownMenuItem className={menuItemSize} onClick={() => setIsShareOpen(true)}>
              <Share2 className="h-4 w-4 mr-2" />
              Share
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className={menuItemSize} onClick={() => setIsCategoryDialogOpen(true)}>
              <Tags className="h-4 w-4 mr-2" />
              Manage Categories
            </DropdownMenuItem>
            <DropdownMenuItem className={menuItemSize} onClick={onManageStores}>
              <Store className="h-4 w-4 mr-2" />
              Manage Stores
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <CategoryManagementDialog
        open={isCategoryDialogOpen}
        onOpenChange={setIsCategoryDialogOpen}
      />

      <ShareDialog
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        title="Shopping List"
        content={generateShoppingListContent(itemsForOutput(groceryItems.filter(item => !item.checked)))}
        type="shopping-list"
      />

      {onAddItems && (
        <FrequentItemsDialog
          isOpen={showFrequentItems}
          onClose={() => setShowFrequentItems(false)}
          onAddItems={onAddItems}
          currentItems={groceryItems}
        />
      )}
    </>
  );
};
