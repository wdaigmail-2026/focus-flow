# Focus Flow

A small, single-page Pomodoro-style focus timer built with plain HTML, CSS, and JavaScript — no build step, no dependencies.

## Features

- **Focus / Short Break / Long Break** timer modes with a circular progress ring
- **Task list** — add tasks, select one to work on, and track how many focus sessions (🍅) went into it
- **Daily streak counter** that resets each day
- **Chime + confetti** celebration when a session finishes
- Everything persists locally via `localStorage` — no backend required

## Running it

Just open `index.html` in a browser:

```bash
open index.html
```

(On Windows, double-click the file, or run `start index.html` from a terminal.)

## Files

- `index.html` — page structure
- `style.css` — layout and theme
- `script.js` — timer logic, task management, persistence
