import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { GroceryItem } from "@/types";
import { FrequentItem, FREQUENT_ITEMS_LIMIT } from "@/utils/itemHistory";
import { loadFrequentItems } from "@/utils/itemHistoryLoader";

interface FrequentItemsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onAddItems: (items: Omit<GroceryItem, 'id' | 'checked'>[]) => void;
  currentItems: GroceryItem[];
}

export const FrequentItemsDialog = ({
  isOpen,
  onClose,
  onAddItems,
  currentItems
}: FrequentItemsDialogProps) => {
  const [frequentItems, setFrequentItems] = useState<FrequentItem[]>([]);
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const fetchFrequentItems = async () => {
    setLoading(true);
    try {
      // Shared with "Add Weekly Basics": this device's history merged with the account's.
      const combinedItems = await loadFrequentItems();
      
      // Filter out items that are already in current shopping list
      const currentItemNames = new Set(currentItems.map(item => item.name.toLowerCase()));
      const filteredFrequent = combinedItems.filter(item => !currentItemNames.has(item.name.toLowerCase()));

      setFrequentItems(filteredFrequent.slice(0, FREQUENT_ITEMS_LIMIT));
    } catch (error) {
      console.error('Error fetching frequent items:', error);
      toast({
        title: "Error",
        description: "Failed to load frequent items",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchFrequentItems();
      setSelectedItems(new Set());
    }
  }, [isOpen]);

  const handleItemToggle = (itemName: string) => {
    const newSelected = new Set(selectedItems);
    if (newSelected.has(itemName)) {
      newSelected.delete(itemName);
    } else {
      newSelected.add(itemName);
    }
    setSelectedItems(newSelected);
  };

  const handleAddSelected = () => {
    const itemsToAdd = frequentItems
      .filter(item => selectedItems.has(item.name))
      .map(item => ({
        name: item.name,
        category: item.category,
        store: item.store,
        quantity: ''
      }));

    if (itemsToAdd.length > 0) {
      onAddItems(itemsToAdd);
      toast({
        title: "Items Added",
        description: `Added ${itemsToAdd.length} items to your shopping list`,
      });
      onClose();
    }
  };

  const formatLastUsed = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    return `${Math.floor(diffDays / 30)} months ago`;
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add Frequent Items</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin" />
              <span className="ml-2">Loading frequent items...</span>
            </div>
          ) : frequentItems.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p>No frequent items found.</p>
              <p className="text-sm mt-1">Items appear here after being added to your shopping list multiple times.</p>
            </div>
          ) : (
            <>
              <div className="text-sm text-gray-600 mb-2">
                Select items to add to your current shopping list:
              </div>
              
              <ScrollArea className="h-64">
                <div className="space-y-2">
                  {frequentItems.map((item) => (
                    <div
                      key={item.name}
                      className="flex items-start space-x-3 p-2 hover:bg-gray-50 rounded-md"
                    >
                      <Checkbox
                        id={`item-${item.name}`}
                        checked={selectedItems.has(item.name)}
                        onCheckedChange={() => handleItemToggle(item.name)}
                        className="mt-1"
                      />
                      <div className="flex-1 min-w-0">
                        <label
                          htmlFor={`item-${item.name}`}
                          className="font-medium text-sm cursor-pointer"
                        >
                          {item.name}
                        </label>
                        <div className="flex flex-wrap gap-1 mt-1">
                          <Badge variant="secondary" className="text-xs">
                            {item.store}
                          </Badge>
                          <Badge variant="outline" className="text-xs">
                            {item.category}
                          </Badge>
                        </div>
                        <div className="text-xs text-gray-500 mt-1">
                          Used {item.frequency} times • Last: {formatLastUsed(item.lastUsed)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>

              <div className="flex justify-between items-center pt-4 border-t">
                <span className="text-sm text-gray-600">
                  {selectedItems.size} item{selectedItems.size !== 1 ? 's' : ''} selected
                </span>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={onClose}>
                    Cancel
                  </Button>
                  <Button 
                    onClick={handleAddSelected}
                    disabled={selectedItems.size === 0}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Selected
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};