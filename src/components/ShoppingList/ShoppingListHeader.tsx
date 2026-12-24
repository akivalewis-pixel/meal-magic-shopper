import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Plus,
  Settings,
  RefreshCw,
  History,
  ListPlus,
  Loader2,
  MoreHorizontal,
  Printer,
  Share2,
  Store,
  Tags,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ShareDialog, generateShoppingListContent } from "@/components/Share";
import { usePrintLogic } from "@/components/Print/usePrintLogic";
import { useWeeklyBasics } from "@/hooks/useWeeklyBasics";
import { GroceryItem, Meal } from "@/types";
import { FrequentItemsDialog } from "./FrequentItemsDialog";
import { CategoryManagementDialog } from "./CategoryManagementDialog";

interface ShoppingListHeaderProps {
  onEditStores: () => void;
  onSortChange: (value: "store" | "department" | "category") => void;
  sortBy: "store" | "department" | "category";
  onAddItem: () => void;
  canAddItem: boolean;
  onResetList?: () => void;
  groceryItems?: GroceryItem[];
  onAddItems?: (items: Omit<GroceryItem, 'id' | 'checked'>[]) => void;
  availableStores?: string[];
  meals?: Meal[];
}

// 44px tall on phones for easy tapping, compact on larger screens.
const touchSize = "h-11 md:h-10";
const menuItemSize = "min-h-11 md:min-h-0";

export const ShoppingListHeader = ({
  onEditStores,
  onSortChange,
  sortBy,
  onAddItem,
  canAddItem,
  onResetList,
  groceryItems = [],
  onAddItems,
  availableStores = [],
  meals = []
}: ShoppingListHeaderProps) => {
  const [showFrequentItems, setShowFrequentItems] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isCategoryDialogOpen, setIsCategoryDialogOpen] = useState(false);
  const { handlePrint } = usePrintLogic();
  const { addWeeklyBasics, loading: addingBasics } = useWeeklyBasics({
    currentItems: groceryItems,
    availableStores,
    onAddItems,
  });

  return (
    <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between mb-6">
      <h2 className="text-2xl font-bold text-gray-800">Shopping List</h2>

      <div className="flex flex-wrap gap-2">
        {onAddItems && (
          <Button
            onClick={addWeeklyBasics}
            disabled={addingBasics}
            className={`${touchSize} flex items-center gap-2`}
          >
            {addingBasics ? <Loader2 className="h-4 w-4 animate-spin" /> : <ListPlus className="h-4 w-4" />}
            Add Weekly Basics
          </Button>
        )}

        {canAddItem && (
          <Button variant="outline" onClick={onAddItem} className={`${touchSize} flex items-center gap-2`}>
            <Plus className="h-4 w-4" />
            Add Item
          </Button>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className={`${touchSize} flex items-center gap-2`}>
              <Settings className="h-4 w-4" />
              Sort by {sortBy}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem className={menuItemSize} onClick={() => onSortChange("store")}>
              Sort by Store
            </DropdownMenuItem>
            <DropdownMenuItem className={menuItemSize} onClick={() => onSortChange("department")}>
              Sort by Department
            </DropdownMenuItem>
            <DropdownMenuItem className={menuItemSize} onClick={() => onSortChange("category")}>
              Sort by Category
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {onResetList && (
          <Button
            variant="outline"
            onClick={onResetList}
            className={`${touchSize} flex items-center gap-2 text-red-600 hover:text-red-700`}
          >
            <RefreshCw className="h-4 w-4" />
            Reset List
          </Button>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" aria-label="More actions" className={`${touchSize} min-w-11`}>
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
              onClick={() => handlePrint(meals, groceryItems, () => groceryItems)}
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
            <DropdownMenuItem className={menuItemSize} onClick={onEditStores}>
              <Store className="h-4 w-4 mr-2" />
              Manage Stores
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <CategoryManagementDialog open={isCategoryDialogOpen} onOpenChange={setIsCategoryDialogOpen} />

      <ShareDialog
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        title="Shopping List"
        content={generateShoppingListContent(groceryItems.filter(item => !item.checked))}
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
    </div>
  );
};
