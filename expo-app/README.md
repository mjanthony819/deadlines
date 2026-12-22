# Deadlines app

A read-only Expo app for the deadlines list in this repo.

- Reads `deadlines.json` from `https://mjanthony819.github.io/deadlines/deadlines.json` on open and on pull to refresh. Nothing is cached locally and nothing is written back.
- **Today** shows open items due today or already overdue, soonest first, with a time-left badge.
- **All** groups every open item by week, with done items struck through at the bottom.
- Tap an item for its title, due date/time and note.
- Dark theme matches the web page: `#12100e` background, `#1b1815` cards, one accent set (red / amber / green by how close the due date is).

## Run it

```sh
npm install
npx expo start
```

Scan the QR with Expo Go (Android) or open the URL Expo Go shows (iOS). Needs Expo SDK 58, which is what the current Expo Go in the app stores supports.

## Files

- `App.js` the whole app (no extra dependencies)
- `index.js` entry point
- `app.json` Expo config
