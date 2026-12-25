// Grocery and shopping list related utility functions
import { GroceryItem, Meal, GroceryCategory } from "@/types";
import { cleanIngredientName } from "./recipeUtils";
import { groceryCategories } from "./constants";

/**
 * Generate a shopping list based on meals and pantry items
 */
export const generateShoppingList = (meals: Meal[], pantryItems: string[], previousItems: GroceryItem[] = []): GroceryItem[] => {
  // Get all ingredients from meals
  const allIngredients = meals.flatMap(meal => 
    meal.ingredients.map(ingredient => {
      // Clean the ingredient name to improve matching
      const cleanedName = cleanIngredientName(ingredient);
      
      // Extract quantity from the ingredient string — handles fractions, mixed numbers, and many units
      let quantity = "1";
      const quantityMatch = ingredient.match(
        /^((?:\d+\s+)?\d+\/\d+|\d+(?:\.\d+)?)\s*(oz|ounces?|cups?|tbsp|tsp|teaspoons?|tablespoons?|lbs?|pounds?|g|grams?|ml|liters?|l|cloves?|cans?|heads?|bunche?s?|stalks?|pieces?|slices?|pinche?s?|dashe?s?|large|medium|small)?\b/i
      );
      if (quantityMatch) {
        quantity = quantityMatch[0].trim();
      }
      
      return {
        id: `${meal.id}-${cleanedName}`,
        name: cleanedName,
        category: determineCategory(cleanedName),
        quantity: quantity,
        checked: false,
        meal: meal.title,
        store: "Unassigned",
        department: ""
      };
    })
  );
  
  // Filter out ingredients that are already in the pantry (using case-insensitive matching)
  const filteredIngredients = allIngredients.filter(
    item => !pantryItems.some(pantryItem => 
      item.name.toLowerCase().includes(pantryItem.toLowerCase()) || 
      pantryItem.toLowerCase().includes(item.name.toLowerCase())
    )
  );
  
  // Find existing grocery items by name for preserving data
  const existingItemsByName: Record<string, GroceryItem> = {};
  
  // Add previous items to the lookup
  previousItems.forEach(item => {
    existingItemsByName[item.name.toLowerCase()] = item;
  });
  
  // Remove duplicates by combining quantities and meals
  const uniqueIngredients = filteredIngredients.reduce((acc, item) => {
    // Look for existing item by name (case insensitive)
    const existingItem = acc.find(i => i.name.toLowerCase() === item.name.toLowerCase());
    
    if (existingItem) {
      // If quantities are numbers, add them, otherwise keep them as is
      const numQuantity = parseFloat(existingItem.quantity);
      const newNumQuantity = parseFloat(item.quantity);
      
      if (!isNaN(numQuantity) && !isNaN(newNumQuantity)) {
        existingItem.quantity = (numQuantity + newNumQuantity).toString();
      } else {
        // If not numeric, try to extract numbers and add them
        const existingMatch = existingItem.quantity.match(/\d+(\.\d+)?/);
        const newMatch = item.quantity.match(/\d+(\.\d+)?/);
        
        if (existingMatch && newMatch) {
          const existingNum = parseFloat(existingMatch[0]);
          const newNum = parseFloat(newMatch[0]);
          const totalNum = existingNum + newNum;
          
          // Replace the number in the existing quantity string
          existingItem.quantity = existingItem.quantity.replace(/\d+(\.\d+)?/, totalNum.toString());
        }
      }
      
      // Update meal reference to show all recipes using this ingredient
      if (!existingItem.meal.includes(item.meal)) {
        existingItem.meal = existingItem.meal ? `${existingItem.meal}, ${item.meal}` : item.meal;
      }
    } else {
      // Check if we have an existing item with the same name from previous items
      const existingPreviousItem = existingItemsByName[item.name.toLowerCase()];
      if (existingPreviousItem) {
        // Preserve store and department information, but ensure store is never empty
        item.store = existingPreviousItem.store || "Unassigned";
        item.department = existingPreviousItem.department || item.department;
      }
      acc.push(item);
    }
    return acc;
  }, [] as GroceryItem[]);
  
  // Sort by store and category
  return uniqueIngredients.sort((a, b) => {
    if (a.store && b.store && a.store !== b.store) {
      return a.store.localeCompare(b.store);
    }
    
    if (a.store && b.store && a.store === b.store) {
      if (a.department && b.department) {
        return a.department.localeCompare(b.department);
      }
      return groceryCategories.findIndex(cat => cat.value === a.category) - 
             groceryCategories.findIndex(cat => cat.value === b.category);
    }
    
    return (a.store || "").localeCompare(b.store || "") || 
           groceryCategories.findIndex(cat => cat.value === a.category) - 
           groceryCategories.findIndex(cat => cat.value === b.category);
  });
};

// Words that place an ingredient in a store section. The match that ends last in the
// name wins (the main word usually comes last: "chicken noodle soup" is a soup), and a
// longer phrase beats a shorter one ending at the same place ("peanut butter" over "butter").
const CATEGORY_KEYWORDS: [GroceryCategory, string[]][] = [
  ['produce', [
    'apple', 'banana', 'orange', 'lemon', 'lime', 'lemon juice', 'lime juice', 'lemon zest', 'lime zest',
    'berry', 'berries', 'strawberry', 'strawberries', 'blueberry', 'blueberries', 'raspberry', 'raspberries',
    'grape', 'melon', 'watermelon', 'peach', 'pear', 'plum', 'mango', 'pineapple', 'avocado', 'cherry', 'cherries',
    'lettuce', 'romaine', 'spinach', 'kale', 'arugula', 'cabbage', 'salad', 'greens',
    'tomato', 'onion', 'shallot', 'scallion', 'leek', 'garlic', 'garlic clove', 'ginger',
    'potato', 'carrot', 'celery', 'broccoli', 'cauliflower', 'zucchini', 'squash', 'pumpkin', 'eggplant',
    'cucumber', 'bell pepper', 'red pepper', 'green pepper', 'chili pepper', 'peppers', 'jalapeno', 'chile',
    'mushroom', 'corn', 'peas', 'green beans', 'asparagus', 'beet', 'radish', 'brussels sprouts', 'bok choy',
    'cilantro', 'parsley', 'basil', 'mint', 'dill', 'chives', 'rosemary', 'sage',
  ]],
  ['deli', [
    'bread', 'bun', 'roll', 'bagel', 'baguette', 'tortilla', 'pita', 'naan', 'croissant', 'muffin', 'flatbread',
    'pizza dough', 'hummus', 'salami', 'prosciutto', 'pepperoni', 'lunch meat', 'deli meat', 'rotisserie chicken',
  ]],
  ['meat', [
    'chicken', 'beef', 'pork', 'turkey', 'lamb', 'veal', 'steak', 'bacon', 'sausage', 'ham', 'meat', 'meatball',
    'hot dog', 'chorizo', 'brisket', 'ribs', 'fish', 'salmon', 'tuna', 'cod', 'tilapia', 'halibut', 'trout',
    'shrimp', 'prawn', 'scallops', 'crab', 'lobster', 'clams', 'mussels',
  ]],
  ['pantry', [
    'oil', 'vinegar', 'sauce', 'paste', 'broth', 'stock', 'soup', 'beans', 'lentils', 'chickpeas',
    'peanut butter', 'almond butter', 'coconut milk', 'coconut cream', 'condensed milk', 'evaporated milk',
    'diced tomatoes', 'crushed tomatoes', 'ketchup', 'mustard', 'mayonnaise', 'mayo', 'salsa', 'dressing',
    'honey', 'syrup', 'jam', 'jelly', 'olives', 'pickles', 'capers', 'nuts', 'almonds', 'walnuts', 'pecans',
    'peanuts', 'cashews', 'seeds', 'raisins', 'crackers', 'chips', 'pretzels', 'popcorn', 'breadcrumbs',
    'crumbs', 'panko', 'coffee', 'tea', 'juice', 'soda', 'wine', 'beer', 'water',
  ]],
  ['grains', [
    'rice', 'pasta', 'spaghetti', 'penne', 'macaroni', 'linguine', 'fettuccine', 'lasagna', 'orzo', 'ravioli',
    'noodle', 'quinoa', 'couscous', 'barley', 'farro', 'oats', 'oatmeal', 'cereal', 'granola', 'grain',
  ]],
  ['spices', [
    'salt', 'pepper', 'black pepper', 'white pepper', 'red pepper flakes', 'pepper flakes', 'peppercorn',
    'spice', 'seasoning', 'powder', 'paprika', 'cumin', 'cinnamon', 'oregano', 'thyme', 'nutmeg', 'turmeric',
    'coriander', 'cayenne', 'cloves', 'cardamom', 'bay leaf', 'bay leaves', 'extract', 'vanilla',
    'flour', 'sugar', 'baking soda', 'yeast', 'cornstarch', 'cocoa', 'chocolate chips', 'sprinkles',
  ]],
  ['dairy', [
    'milk', 'buttermilk', 'cheese', 'cheddar', 'mozzarella', 'parmesan', 'feta', 'ricotta', 'yogurt',
    'butter', 'cream', 'half and half', 'egg', 'margarine',
  ]],
  ['frozen', ['ice cream', 'popsicle', 'sorbet', 'ice']],
];

const DRIED_HERBS = ['basil', 'parsley', 'dill', 'chives', 'rosemary', 'sage', 'mint', 'cilantro'];

const keywordPattern = (keyword: string) => new RegExp(`\\b${keyword}(?:es|s)?\\b`, 'g');

/**
 * Guess the store section of an ingredient based on common items
 */
export const determineCategory = (ingredient: string): GroceryCategory => {
  const name = ingredient.toLowerCase();

  // How the item is sold decides the section before what it is made of.
  if (/\bfrozen\b/.test(name)) return 'frozen';
  if (/\b(canned|jarred)\b/.test(name)) return 'pantry';

  let best: { category: GroceryCategory; end: number; length: number } | null = null;
  for (const [category, keywords] of CATEGORY_KEYWORDS) {
    for (const keyword of keywords) {
      for (const match of name.matchAll(keywordPattern(keyword))) {
        const end = match.index + match[0].length;
        if (!best || end > best.end || (end === best.end && keyword.length > best.length)) {
          best = { category, end, length: keyword.length };
        }
      }
    }
  }

  if (!best) return 'other';

  // Dried herbs sit with the spices, other dried produce with the shelf-stable goods.
  if (best.category === 'produce' && /\b(dried|ground)\b/.test(name)) {
    return DRIED_HERBS.some(herb => name.includes(herb)) || /\bground\b/.test(name) ? 'spices' : 'pantry';
  }

  return best.category;
};
