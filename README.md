# Deadlines

One list, two views:

- The page: https://mjanthony819.github.io/deadlines/
- The iPhone widget: `deadline-widget.js`, run in Scriptable (small shows 3 items, medium shows 4).

## Updating

Edit `deadlines.json` and commit. Both the page and the widget read it, so nothing else changes.

```json
{
  "title": "Road Safety Hackathon submission, IIT Madras",
  "due": "2026-12-26T23:59:00+05:30",
  "note": "",
  "done": false,
  "doneOn": null
}
```

- `due` is an ISO timestamp with the IST offset (`+05:30`). A date with no stated time goes to `23:59`.
- Set `"done": true` and `"doneOn": "YYYY-MM-DD"` when it is finished. Done items move to the bottom of the page instead of disappearing.
- `note` is optional and shows after the date.

GitHub Pages takes about a minute to redeploy. A browser or CDN cache can hold the old file for up to ten minutes; the page and widget both add a timestamp to the request, so a reload picks up the new copy.
