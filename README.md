# Deadlines

One list, three views:

- Page (fallback, add to the home screen): https://mjanthony819.github.io/deadlines/
- JSON: https://mjanthony819.github.io/deadlines/deadlines.json
- `deadlines.shortcut`: fetches the JSON, keeps what is due today or overdue, and adds one reminder per task dated today.

## Daily reminders

1. Open `deadlines.shortcut` on the iPhone and add it to Shortcuts.
2. Automations tab, New Automation, Time of Day, 8:00, Daily, Run Immediately.
3. Pick the "Deadlines" shortcut. First run asks for Reminders access, allow it.

Note: the shortcut adds a reminder for every open task that is due today or overdue, so a task left open shows up again the next morning until it is marked done.

## Updating the list

Edit `deadlines.json` and commit. The page and the shortcut both read it.

```json
{
  "title": "Road Safety Hackathon submission, IIT Madras",
  "due": "2026-12-26T23:59:00+05:30",
  "dueDay": "2026-12-26",
  "note": "",
  "state": "open",
  "doneOn": null
}
```

- `due` is the exact IST timestamp the page shows.
- `dueDay` is the same day as `YYYY-MM-DD`, used by the shortcut to decide what is due today.
- `state` is `open` or `done`. Set `done` (and `doneOn`) when it is finished; done items move to the bottom of the page and drop out of the reminders.
- `note` is optional.

GitHub Pages takes about a minute to redeploy. The page adds a timestamp to its request, so a reload picks up the new copy.
