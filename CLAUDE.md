# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```sh
npm run dev        # Vite dev server on port 3671
npm run build      # tsc -b (typecheck, noEmit) then vite build
npm run lint       # biome check
npm run lint:fix   # biome check --write
npm run preview    # serve the production build
```

There is no test framework in this project — do not assume one exists or invent test commands.

Linting/formatting is **Biome** (not ESLint/Prettier), and it runs in three places: `npm run lint`, the `vite-plugin-biome` plugin during `dev`/`build` (with `applyFixes: true`, so it may rewrite files as you work), and a Husky `pre-commit` hook via lint-staged. Notable style settings in [biome.json](biome.json): tabs, single quotes (including JSX), `bracketSpacing: false`, line width 90, CRLF line endings.

`README.md` is the unmodified Vite starter template and describes an ESLint setup that does not exist here — ignore it.

## Architecture

A gallery of full-screen canvas animations built on **react-konva**, with per-animation settings that are edited through an auto-generated form.

### Single Stage, pages are Layers

[src/App.tsx](src/App.tsx) nests every animation route under the `Home` layout. [src/pages/Home/index.tsx](src/pages/Home/index.tsx) owns the one and only Konva `<Stage>`, the window-size listener, fullscreen/idle state, and the shared `settings` state; it renders `<Outlet context={{windowSize, settings, updateSettings}} />` *inside* the Stage. Consequence: **an animation page's root element must be a Konva node** (`<Layer>`, or a fragment of Layers) — never a DOM element. Pages read `windowSize` via `useOutletContext<OutletContext<typeof XSettings>>()`.

Routes are registered as data in [src/common/constants/routes.tsx](src/common/constants/routes.tsx) (a `[path, element, icon]` tuple list). That same array drives the nav dialog's buttons, so adding an entry there wires up both routing and navigation. `/` renders `CherryBlossom` as the index route.

### Settings

Each animation owns a `settings.ts` exporting `new Settings('Name', schema)` — see [src/common/utils/settings.ts](src/common/utils/settings.ts). The schema is a Zod object whose `.default({...})` supplies the initial values; `Settings` calls `schema.parse(undefined)` to materialize them, and enforces globally unique names (constructing two `Settings` with the same name throws).

Settings live in `Home`'s state, not per-page. This produces a handshake every page must follow:

```ts
useEffect(() => updateSettings(XSettings), []);          // claim the shared slot on mount
if (settings.name !== XSettings.name) return null;        // bail until the claim lands
```

The `settings.name !== XSettings.name` guard is not defensive noise — on a route change the new page renders before the shared settings have been swapped, so reading `settings.value` without it accesses the previous animation's shape.

[src/pages/Home/SettingsDialog.tsx](src/pages/Home/SettingsDialog.tsx) generates the form by walking the *runtime value*, not the schema, and assumes exactly two levels of nesting (`group.field`, submitted as a dotted input `name`). The widget is chosen from the value's JS type by `inputType` in [src/common/utils/form.ts](src/common/utils/form.ts): boolean → `Switch`, number → number field, hex-color string → color picker, else text. So **the default value's type is what determines the control** — a numeric setting defaulted to a string renders as text. On save, `schema.safeParse` errors are flattened into per-field messages by joining `issue.path` with `.`.

A group literally named `constant` is skipped by the dialog — that is the convention for derived/layout values that belong to the settings object but must not be user-editable (e.g. the clock's hand dimensions).

### Animation loops

Motion state lives in plain mutable classes in each page's `animation.ts` (`Petal.fall()`, `Lantern.float()`, `BrickBreaker.animate()`), with no React involvement. The component owns the `requestAnimationFrame` loop and re-renders by setting state to a new array wrapping the *same mutated instances*:

```ts
setPetals(petals => petals.map(p => { p.fall(); return p; }));
```

Konva props are read fresh each frame, so mutation-in-place is intentional here; don't "fix" it into immutable updates. Always store the handle in a ref and `cancelAnimationFrame` on cleanup.

Note that these classes read `window.innerWidth/innerHeight` directly rather than the `windowSize` context, so they do not reflow on resize until re-instantiated.

### Shared code

`src/common/` is barrel-exported per folder (`constants`, `utils`, `types`, `hooks`, `components`, `icons`); import from the folder, not the file — except `Settings`, which is imported from `../../common/utils/settings` directly (it is deliberately not in the `utils` barrel).

- [src/common/constants/color.ts](src/common/constants/color.ts) — Tailwind-style `Color.<Name>[50..950]` palette plus `HexColorRegex`; use these instead of raw hex in defaults.
- MUI theme in [src/theme.ts](src/theme.ts) adds an `outlined` Fab variant, declared to TypeScript in [src/common/types/mui.d.ts](src/common/types/mui.d.ts).

### Adding an animation

1. `src/pages/<Name>/settings.ts` — Zod schema with `.default()`, exported as `new Settings('<Name>', schema)`.
2. `src/pages/<Name>/animation.ts` — mutable motion classes (skip if the animation is purely derived from time, as in `Clock`).
3. `src/pages/<Name>/index.tsx` — Konva `<Layer>` component doing the `updateSettings`/name-guard handshake and driving the rAF loop.
4. Register the tuple in [src/common/constants/routes.tsx](src/common/constants/routes.tsx), adding an icon to [src/common/icons/](src/common/icons/) if MUI has none.

## Deployment

Vercel, with [vercel.json](vercel.json) rewriting all paths to `/` so the client-side router handles deep links.
