import React, { useState } from "react";
import { GroceryItem } from "@/types";
import { isDefaultCategory } from "@/utils/categories";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Plus, ChevronDown } from "lucide-react";
import { useCustomCategories } from "@/contexts/CustomCategoriesContext";

interface CategoryDropdownProps {
  item: GroceryItem;
  onCategoryChange: (item: GroceryItem, category: string) => void;
}

export const CategoryDropdown = ({
  item,
  onCategoryChange
}: CategoryDropdownProps) => {
  const {
    addCustomCategory,
    defaultCategoryOverrides,
    getCategoryDisplayName,
    getAllCategories,
    resolveCategory
  } = useCustomCategories();

  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  // Categories in the user's shopping order
  const currentCategory = resolveCategory(item.category);
  const allCategories = getAllCategories().map(name => ({
    name,
    isDefault: isDefaultCategory(name),
    displayName: getCategoryDisplayName(name)
  }));

  const handleCategorySelect = (category: string) => {
    onCategoryChange(item, category);
    setIsOpen(false);
  };

  const handleAddNewCategory = () => {
    if (newCategoryName.trim()) {
      const added = addCustomCategory(newCategoryName.trim());
      if (added) onCategoryChange(item, added);
      setNewCategoryName("");
      setIsAddingNew(false);
      setIsOpen(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleAddNewCategory();
    } else if (e.key === 'Escape') {
      setIsAddingNew(false);
      setNewCategoryName("");
    }
  };

  const handleTriggerClick = (e: React.MouseEvent) => {
    e.stopPropagation();
  };

  const getCurrentDisplayName = () => {
    return getCategoryDisplayName(currentCategory);
  };

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button 
          variant="outline" 
          size="sm" 
          className="h-11 md:h-8 text-xs min-w-20 justify-between"
          onClick={handleTriggerClick}
        >
          <span className="truncate">{getCurrentDisplayName()}</span>
          <ChevronDown className="h-3 w-3 ml-1 flex-shrink-0" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48 bg-white z-50">
        {allCategories.map(({ name, isDefault, displayName }) => (
          <DropdownMenuItem
            key={name}
            onClick={() => handleCategorySelect(name)}
            className={currentCategory === name ? "bg-accent" : ""}
          >
            {displayName}
            {!isDefault && <span className="text-xs text-muted-foreground ml-auto">Custom</span>}
            {isDefault && defaultCategoryOverrides[name] && (
              <span className="text-xs text-blue-600 ml-auto">Renamed</span>
            )}
          </DropdownMenuItem>
        ))}
        
        <DropdownMenuSeparator />
        
        {isAddingNew ? (
          <div className="p-2">
            <Input
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              onKeyDown={handleKeyDown}
              onBlur={handleAddNewCategory}
              placeholder="New category name"
              className="h-8 text-xs"
              autoFocus
            />
          </div>
        ) : (
          <DropdownMenuItem
            onClick={() => setIsAddingNew(true)}
            className="text-blue-600"
          >
            <Plus className="h-3 w-3 mr-2" />
            Add New Category
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};