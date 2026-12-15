# Seating planner

Plan tables for an event: drag them around the room, set seats and guests, and undo anything.

Demo: https://khoa252000.github.io/angular-seating-planner/

A personal project in Angular 22, written with Claude Code. The plan is saved in your browser only.

## Features

- Drag tables on an SVG map. They snap to a grid and stay inside the room.
- Use the keyboard instead: Tab to a table, arrow keys to move it, Delete to remove it.
- Undo and redo with the buttons, or with Ctrl+Z and Ctrl+Y.
- Edit a table in a form that refuses more guests than seats.
- Changes are saved automatically, and the page tells you if saving fails.

## How it is built

| File | What it does |
|---|---|
| `src/app/history.ts` | Undo and redo over an immutable value, exposed as signals |
| `src/app/seating.ts` | Pure functions: grid, room limits, chair positions, reading a saved plan |
| `src/app/seating-store.ts` | Application state, with RxJS `debounceTime` for autosave |
| `src/app/seating-map.ts` | The SVG map, with pointer and keyboard input |
| `src/app/table-form.ts` | The reactive form and its cross-field check |

A drag updates a local signal and reaches the store only on release, so one drag is one undo step.

## Run it

You need Node.js 22.22.3 or newer.

```bash
npm install
npm start        # http://localhost:4200
npm test
npm run build
```

The demo is the content of `dist/angular-seating-planner/browser`, pushed to the `gh-pages` branch.

## Limits

- One room with a fixed size.
- Tables can overlap.
- No sharing between devices.

## License

MIT
