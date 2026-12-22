# PathFlow (`study-timeline-app`) — Agent Skill Routing Rules

This project is a ~43k-LOC React + Vite + TypeScript + Tailwind v4 + Supabase + Capacitor Android + Chrome Extension codebase.
Automatically apply the installed skills below based on the task — do not wait for the user to name them:

## 1. Codebase Exploration & Architecture → `graphify`
- Before broad file searches or refactoring large modules (especially `src/App.tsx`, `src/utils/scheduler.ts`, `api/`, `supabase/`), consult `graphify-out/GRAPH_REPORT.md` and `graphify-out/graph.json` via the `graphify` skill.
- After major structural refactors, remind or run `graphify update .` if the git hook has not already updated it.

## 2. UI / UX, Styling, Layouts & Components → `ui-ux-pro-max`
- Whenever designing, building, polishing, or reviewing pages, modals, dashboards, Landing Page, themes (`src/utils/themeEngine.ts`), or mobile (Capacitor) views, activate `ui-ux-pro-max` and query its local design database before writing UI code.

## 3. Non-Trivial Features, Refactors & Bug Fixes → `superpowers`
- New features or architecture changes: follow `brainstorming` → `writing-plans` → `test-driven-development` (`vitest`) → `verification-before-completion`.
- Bugs, test failures, or unexpected behavior: follow `systematic-debugging` before proposing fixes.
- Skip heavy multi-step ceremony for trivial 1–2 line edits.

## 4. Keep Code Minimal & Avoid Bloat → `ponytail`
- Apply `ponytail` discipline (reuse existing helpers/components, avoid unnecessary dependencies/abstractions, keep diffs small) — especially when touching large files like `src/App.tsx` and `src/utils/scheduler.ts`.
- Never skip security, validation, error handling, accessibility, or tests required by `superpowers`.
