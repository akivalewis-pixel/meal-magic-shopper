# Project rules

- Tests run with Vitest 3 (`bunx vitest run`); newer Vitest majors need a newer Vite than this project uses.
- Shopping history (frequent items, last-used store) has one source: pure logic in `src/utils/itemHistory.ts`, data loading in `src/utils/itemHistoryLoader.ts`. Why: the Frequent Items dialog, Weekly Basics and the add-item form must agree.
