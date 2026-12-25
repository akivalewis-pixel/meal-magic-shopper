# Project rules

- Tests run with Vitest 3 (`bunx vitest run`); newer Vitest majors need a newer Vite than this project uses.
- Shopping history (frequent items, last-used store) has one source: pure logic in `src/utils/itemHistory.ts`, data loading in `src/utils/itemHistoryLoader.ts`. Why: the Frequent Items dialog, Weekly Basics and the add-item form must agree.
- Category rules (default order, reorder, delete-to-Other) are pure functions in `src/utils/categories.ts`; `CustomCategoriesContext` holds the state. A deleted or renamed category never rewrites items: views resolve it with `resolveCategory` / `getCategoryDisplayName`. Why: no changes to shopping-list sync.
