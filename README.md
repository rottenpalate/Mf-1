# Mousey Float

A small, draggable sitting-Mousey picture that floats over the chat. Click her and the LumiAgent workshop tab opens.

## Files

- `spindle.json` — manifest (frontend only, `ui_panels` permission, auto-granted)
- `src/frontend.ts` — mounts the float widget (96×96), click opens the drawer tab/command whose id or label matches LumiAgent / Mousey
- `src/drag.ts` — pointer drag with a 5px dead zone (a drag never counts as a click), arrow keys nudge 10px / 40px with Shift
- `assets/mousey-sit.jpg` — the sitting picture. It is uploaded into the theme asset bundle and loaded from `/api/v1/theme-assets/5e0452a1-728c-40dd-88c0-99453acfb621/content` (see `IMAGE_URL` in `src/frontend.ts`).

## Build

```bash
cd mousey-float
bun install
bun run build
```

That writes `dist/frontend.js`. A plain `bun build` is enough (no asset plugin is needed — the picture is fetched from the theme asset URL, not bundled). Lumiverse's install-time auto-build runs the same command, but building first means you can see errors before installing.

## Install

Either:

1. **Local import (operator):** copy this folder to `data/extensions/mousey-float` on the server, open the Spindle Panel (drawer → Extensions) → **Add Extension** → **Import Local** → `mousey-float`.
2. **GitHub:** replace the placeholder `github` / `homepage` in `spindle.json` with a real repo URL, push the folder, then paste the repo URL into **Install from Source**.

After install, flip the **Enable** toggle.

## Move it

Drag her anywhere; the position is remembered in `localStorage` under `mousey-float:position-v1`.

## Swap the picture

Re-upload the new image to the active theme asset bundle (slug `assets/mousey-sit.jpg`), or change `IMAGE_URL` to the new asset's content URL and rebuild.
