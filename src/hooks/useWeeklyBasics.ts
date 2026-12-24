import { useCallback, useRef, useState } from "react";
import { GroceryItem } from "@/types";
import { useToast } from "@/hooks/use-toast";
import { logger } from "@/utils/logger";
import { selectWeeklyBasics } from "@/utils/itemHistory";
import { loadFrequentItems } from "@/utils/itemHistoryLoader";

interface UseWeeklyBasicsProps {
  currentItems: GroceryItem[];
  availableStores: string[];
  onAddItems?: (items: Omit<GroceryItem, "id" | "checked">[]) => void;
}

/** One-tap add of the user's frequent items that are missing from the list. */
export function useWeeklyBasics({ currentItems, availableStores, onAddItems }: UseWeeklyBasicsProps) {
  const [loading, setLoading] = useState(false);
  const busy = useRef(false);
  const { toast } = useToast();

  const addWeeklyBasics = useCallback(async () => {
    if (!onAddItems || busy.current) return;
    busy.current = true;
    setLoading(true);
    try {
      const frequent = await loadFrequentItems();
      const basics = selectWeeklyBasics(frequent, currentItems, availableStores);

      if (frequent.length === 0) {
        toast({
          title: "No weekly basics yet",
          description: "Items you add to your list more than once will show up here.",
        });
      } else if (basics.length === 0) {
        toast({ title: "You're all set", description: "Your weekly basics are already on the list." });
      } else {
        onAddItems(basics);
        toast({
          title: "Weekly basics added",
          description: `Added ${basics.length} item${basics.length === 1 ? "" : "s"} to your shopping list.`,
        });
      }
    } catch (error) {
      logger.error("Weekly basics failed:", error);
      toast({
        title: "Something went wrong",
        description: "We couldn't add your weekly basics. Please try again.",
        variant: "destructive",
      });
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }, [onAddItems, currentItems, availableStores, toast]);

  return { addWeeklyBasics, loading };
}
