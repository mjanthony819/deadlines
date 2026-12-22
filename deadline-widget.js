// Deadlines widget for Scriptable (iPhone)
// Paste this whole file into a new Scriptable script, then long-press the home screen,
// add a Scriptable widget, and pick this script. Small shows 3 items, medium shows 4.
// The list comes from deadlines.json, the same file the web page reads.

const DATA_URL = "https://mjanthony819.github.io/deadlines/deadlines.json";
const PAGE_URL = "https://mjanthony819.github.io/deadlines/";
const TZ = "Asia/Kolkata";

const COLORS = {
  bg: "#12100e",
  title: "#f2ece1",
  muted: "#a29786",
  red: "#e5534b",
  amber: "#dda23c",
  green: "#5aa873",
};

function tone(diff) {
  if (diff < 0) return COLORS.red;
  if (diff <= 48 * 3600 * 1000) return COLORS.red;
  if (diff <= 7 * 86400 * 1000) return COLORS.amber;
  return COLORS.green;
}

function chipLabel(diff) {
  const a = Math.abs(diff);
  if (diff < 0) {
    return a < 86400000
      ? "late " + Math.max(1, Math.round(a / 3600000)) + "h"
      : "late " + Math.ceil(a / 86400000) + "d";
  }
  if (a < 3600000) return Math.max(1, Math.round(a / 60000)) + "m";
  if (a < 86400000) return Math.max(1, Math.round(a / 3600000)) + "h";
  return Math.floor(a / 86400000) + "d";
}

function addRow(widget, item, now) {
  const due = new Date(item.due).getTime();
  const diff = due - now;
  const row = widget.addStack();
  row.layoutHorizontally();
  row.centerAlignContent();

  const title = row.addText(item.title);
  title.font = Font.mediumSystemFont(11.5);
  title.textColor = new Color(COLORS.title);
  title.lineLimit = 1;
  title.minimumScaleFactor = 0.8;

  row.addSpacer(6);

  const chip = row.addText(chipLabel(diff));
  chip.font = Font.semiboldMonospacedSystemFont(10.5);
  chip.textColor = new Color(tone(diff));
  chip.lineLimit = 1;
}

async function build() {
  const widget = new ListWidget();
  widget.backgroundColor = new Color(COLORS.bg);
  widget.url = PAGE_URL;
  widget.setPadding(11, 13, 11, 13);

  const family = config.widgetFamily || "medium";
  const limit = family === "small" ? 3 : 4;

  let data = null;
  let error = null;
  try {
    const req = new Request(DATA_URL + "?t=" + Date.now());
    req.timeoutInterval = 15;
    req.headers = { "Cache-Control": "no-cache" };
    data = await req.loadJSON();
  } catch (e) {
    error = String(e && e.message ? e.message : e);
  }

  const head = widget.addStack();
  head.layoutHorizontally();
  head.centerAlignContent();
  const label = head.addText("Deadlines");
  label.font = Font.semiboldSystemFont(11);
  label.textColor = new Color(COLORS.muted);
  head.addSpacer();

  if (error) {
    widget.addSpacer(4);
    const t = widget.addText("Could not load the list");
    t.font = Font.systemFont(11);
    t.textColor = new Color(COLORS.red);
    const d = widget.addText(error);
    d.font = Font.systemFont(9);
    d.textColor = new Color(COLORS.muted);
    d.lineLimit = 2;
    widget.refreshAfterDate = new Date(Date.now() + 10 * 60 * 1000);
    return widget;
  }

  const now = Date.now();
  const items = (data.items || [])
    .filter((i) => !i.done)
    .sort((a, b) => new Date(a.due) - new Date(b.due));

  const count = head.addText(items.length + " open");
  count.font = Font.systemFont(10.5);
  count.textColor = new Color(COLORS.muted);

  widget.addSpacer(5);

  if (!items.length) {
    const t = widget.addText("Nothing open");
    t.font = Font.systemFont(11);
    t.textColor = new Color(COLORS.muted);
  } else {
    items.slice(0, limit).forEach((item, i) => {
      if (i > 0) widget.addSpacer(3);
      addRow(widget, item, now);
    });
  }

  widget.addSpacer();
  widget.refreshAfterDate = new Date(Date.now() + 30 * 60 * 1000);
  return widget;
}

const widget = await build();
if (config.runsInWidget) {
  Script.setWidget(widget);
} else {
  await widget.presentMedium();
}
Script.complete();
