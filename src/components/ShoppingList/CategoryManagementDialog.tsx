import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowDown, ArrowUp, Check, Edit2, Plus, RotateCcw, Trash2, X } from "lucide-react";
import { useCustomCategories } from "@/contexts/CustomCategoriesContext";
import { FALLBACK_CATEGORY } from "@/utils/categories";

interface CategoryManagementDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// 44px on phones for easy tapping, compact on larger screens.
const iconButton = "h-11 w-11 md:h-8 md:w-8 p-0 shrink-0";

export const CategoryManagementDialog = ({ open, onOpenChange }: CategoryManagementDialogProps) => {
  const {
    getAllCategories,
    getCategoryDisplayName,
    addCustomCategory,
    removeCategory,
    renameCategory,
    moveCategory,
    resetCategoriesToDefault,
  } = useCustomCategories();

  const [newCategoryName, setNewCategoryName] = useState("");
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");

  const categories = getAllCategories();

  const handleAddCategory = () => {
    if (!newCategoryName.trim()) return;
    addCustomCategory(newCategoryName);
    setNewCategoryName("");
  };

  const startEdit = (category: string) => {
    setEditingCategory(category);
    setEditValue(getCategoryDisplayName(category));
  };

  const cancelEdit = () => {
    setEditingCategory(null);
    setEditValue("");
  };

  const saveEdit = (category: string) => {
    renameCategory(category, editValue);
    cancelEdit();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Manage Categories</DialogTitle>
          <DialogDescription>
            Put categories in the order you walk the store. Your shopping list follows this order.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Label htmlFor="new-category">Add New Category</Label>
          <div className="flex gap-2">
            <Input
              id="new-category"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddCategory();
                }
              }}
              placeholder="e.g., Beverages"
              className="flex-1 h-11 md:h-10"
            />
            <Button
              onClick={handleAddCategory}
              disabled={!newCategoryName.trim()}
              aria-label="Add category"
              className="h-11 w-11 md:h-10 md:w-10 p-0 shrink-0"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <ol className="space-y-1 overflow-y-auto min-h-0 flex-1 -mx-1 px-1" aria-label="Categories in shopping order">
          {categories.map((category, index) => {
            const displayName = getCategoryDisplayName(category);
            return (
              <li
                key={category}
                className="flex items-center gap-1 rounded-md border border-border bg-background p-1"
              >
                {editingCategory === category ? (
                  <>
                    <Input
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          saveEdit(category);
                        } else if (e.key === "Escape") {
                          e.stopPropagation();
                          cancelEdit();
                        }
                      }}
                      aria-label={`New name for ${displayName}`}
                      className="h-11 md:h-8 text-sm flex-1"
                      autoFocus
                    />
                    <Button
                      onClick={() => saveEdit(category)}
                      variant="ghost"
                      aria-label="Save name"
                      className={iconButton}
                    >
                      <Check className="h-4 w-4" />
                    </Button>
                    <Button onClick={cancelEdit} variant="ghost" aria-label="Cancel rename" className={iconButton}>
                      <X className="h-4 w-4" />
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      onClick={() => moveCategory(category, "up")}
                      disabled={index === 0}
                      variant="ghost"
                      aria-label={`Move ${displayName} up`}
                      className={iconButton}
                    >
                      <ArrowUp className="h-4 w-4" />
                    </Button>
                    <Button
                      onClick={() => moveCategory(category, "down")}
                      disabled={index === categories.length - 1}
                      variant="ghost"
                      aria-label={`Move ${displayName} down`}
                      className={iconButton}
                    >
                      <ArrowDown className="h-4 w-4" />
                    </Button>
                    <span className="flex-1 min-w-0 truncate px-1 text-sm">{displayName}</span>
                    <Button
                      onClick={() => startEdit(category)}
                      variant="ghost"
                      aria-label={`Rename ${displayName}`}
                      className={iconButton}
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    {category === FALLBACK_CATEGORY ? (
                      <span className={iconButton} aria-hidden="true" />
                    ) : (
                      <Button
                        onClick={() => removeCategory(category)}
                        variant="ghost"
                        aria-label={`Delete ${displayName}`}
                        className={`${iconButton} text-destructive hover:text-destructive`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </>
                )}
              </li>
            );
          })}
        </ol>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">
            Items in a deleted category move to {getCategoryDisplayName(FALLBACK_CATEGORY)}.
          </p>
          <Button variant="outline" size="sm" onClick={resetCategoriesToDefault} className="h-11 md:h-9">
            <RotateCcw className="h-4 w-4 mr-2" />
            Reset to default order
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
