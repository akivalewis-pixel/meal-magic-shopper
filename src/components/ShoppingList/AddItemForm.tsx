
import React, { useState, useEffect, useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectSeparator, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCustomCategories } from "@/contexts/CustomCategoriesContext";
import { GroceryItem } from "@/types";
import { v4 as uuidv4 } from "uuid";
import { getLastUsedStore } from "@/utils/itemHistory";
import { loadLastStoreMap } from "@/utils/itemHistoryLoader";
import { CategoryManagementDialog } from "./CategoryManagementDialog";
import { FALLBACK_CATEGORY } from "@/utils/categories";

// Select value for the "add a new category" entry; never saved as a category.
const ADD_CATEGORY_OPTION = "__add_category__";

interface AddItemFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  availableStores: string[];
  onAddItem: (item: GroceryItem) => void;
  archivedItems?: GroceryItem[];
  onSearchArchivedItems?: (searching: boolean) => void;
  isSearchingArchived?: boolean;
}

export const AddItemForm = ({ 
  open, 
  onOpenChange, 
  availableStores, 
  onAddItem,
  archivedItems = [],
  onSearchArchivedItems,
  isSearchingArchived = false
}: AddItemFormProps) => {
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [category, setCategory] = useState(FALLBACK_CATEGORY);
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [isManagingCategories, setIsManagingCategories] = useState(false);
  const [store, setStore] = useState("Unassigned"); // Default to "Unassigned"
  // Once the user picks a store themselves, stop suggesting one.
  const [storeTouched, setStoreTouched] = useState(false);
  const [lastStores, setLastStores] = useState<Map<string, string>>(new Map());
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState<"add" | "search">("add");
  const { getAllCategories, getCategoryDisplayName, addCustomCategory, resolveCategory } = useCustomCategories();
  // If the chosen category is deleted while this form is open, fall back to Other.
  const selectedCategory = resolveCategory(category);

  const handleAddCategory = () => {
    if (!newCategoryName.trim()) return;
    const added = addCustomCategory(newCategoryName);
    if (added) setCategory(added);
    setNewCategoryName("");
    setIsAddingCategory(false);
  };
  
  useEffect(() => {
    if (onSearchArchivedItems) {
      onSearchArchivedItems(activeTab === "search");
    }
  }, [activeTab, onSearchArchivedItems]);

  // Load where each item was last bought, every time the form opens.
  useEffect(() => {
    if (!open) return;
    let active = true;
    loadLastStoreMap()
      .then((map) => { if (active) setLastStores(map); })
      .catch(() => { /* No history available: the store simply stays Unassigned. */ });
    return () => { active = false; };
  }, [open]);

  const rememberedStore = useMemo(
    () => getLastUsedStore(name, lastStores, availableStores),
    [name, lastStores, availableStores]
  );
  const selectedStore = storeTouched ? store : (rememberedStore ?? "Unassigned");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const newItem: GroceryItem = {
      id: uuidv4(),
      name: name.trim(),
      quantity: quantity || "1",
      category: selectedCategory as any,
      checked: false,
      store: selectedStore
    };

    console.log("AddItemForm: Creating new item:", newItem);
    onAddItem(newItem);
    resetForm();
    // Close dialog after a microtask to let state settle
    setTimeout(() => onOpenChange(false), 0);
  };

  const resetForm = () => {
    setName("");
    setQuantity("1");
    setCategory(FALLBACK_CATEGORY);
    setIsAddingCategory(false);
    setNewCategoryName("");
    setStore("Unassigned"); // Reset to "Unassigned"
    setStoreTouched(false);
    setSearchTerm("");
    setActiveTab("add");
  };

  return (
    <Dialog 
      open={open} 
      onOpenChange={(value) => {
        if (!value) resetForm();
        onOpenChange(value);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Shopping List</DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as "add" | "search")} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="add">Add New Item</TabsTrigger>
            <TabsTrigger value="search">Search Archive</TabsTrigger>
          </TabsList>
          
          <TabsContent value="add" className="pt-4">
            <form onSubmit={handleSubmit} className="space-y-4 py-4">
              <div>
                <Label htmlFor="item-name">Item Name</Label>
                <Input 
                  id="item-name" 
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter item name"
                  className="mt-1"
                  required
                  autoFocus
                />
              </div>

              <div>
                <Label htmlFor="item-quantity">Quantity</Label>
                <Input 
                  id="item-quantity" 
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder="e.g., 2, 1lb, 500g"
                  className="mt-1"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="item-category">Category</Label>
                  <Button
                    type="button"
                    variant="link"
                    size="sm"
                    className="h-auto p-0 text-xs"
                    onClick={() => setIsManagingCategories(true)}
                  >
                    Manage categories
                  </Button>
                </div>
                {isAddingCategory ? (
                  <div className="mt-1 flex gap-2">
                    <Input
                      id="item-category"
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          // Add the category without submitting the item
                          e.preventDefault();
                          handleAddCategory();
                        } else if (e.key === "Escape") {
                          e.stopPropagation();
                          setIsAddingCategory(false);
                          setNewCategoryName("");
                        }
                      }}
                      placeholder="New category name"
                      className="flex-1"
                      autoFocus
                    />
                    <Button type="button" onClick={handleAddCategory} disabled={!newCategoryName.trim()}>
                      Add
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setIsAddingCategory(false);
                        setNewCategoryName("");
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <Select
                    value={selectedCategory}
                    onValueChange={(value) => {
                      if (value === ADD_CATEGORY_OPTION) setIsAddingCategory(true);
                      else setCategory(value);
                    }}
                  >
                    <SelectTrigger id="item-category" className="mt-1">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {getAllCategories().map((cat) => (
                        <SelectItem key={cat} value={cat}>
                          {getCategoryDisplayName(cat)}
                        </SelectItem>
                      ))}
                      <SelectSeparator />
                      <SelectItem value={ADD_CATEGORY_OPTION} className="text-primary">
                        + Add category...
                      </SelectItem>
                    </SelectContent>
                  </Select>
                )}
              </div>

              <div>
                <Label htmlFor="item-store">Store</Label>
                <Select
                  value={selectedStore}
                  onValueChange={(value) => {
                    setStore(value);
                    setStoreTouched(true);
                  }}
                >
                  <SelectTrigger id="item-store" className="mt-1">
                    <SelectValue placeholder="Select store" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Unassigned">Unassigned</SelectItem>
                    {availableStores
                      .filter(storeName => storeName !== "Unassigned")
                      .map((storeName) => (
                        <SelectItem key={storeName} value={storeName}>
                          {storeName}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
                {!storeTouched && rememberedStore && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Last bought at {rememberedStore}
                  </p>
                )}
              </div>

              <DialogFooter>
                <Button type="submit">Add Item</Button>
              </DialogFooter>
            </form>
          </TabsContent>
          
          <TabsContent value="search" className="pt-4">
            <div className="space-y-4">
              <div>
                <Label htmlFor="archive-search">Search Archived Items</Label>
                <Input 
                  id="archive-search" 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search archived items..."
                  className="mt-1"
                  autoFocus
                />
              </div>
              
              <p className="text-sm text-muted-foreground">
                {archivedItems.length} items in archive. Use the search field to find archived items.
              </p>
              
              <DialogFooter>
                <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
              </DialogFooter>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};
