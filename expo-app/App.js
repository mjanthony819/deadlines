import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";

// Live feed. Nothing is cached locally and nothing is written back.
const FEED = "https://mjanthony819.github.io/deadlines/deadlines.json";

const IST_MS = 19800 * 1000; // +05:30
const DAY = 86400000;

const C = {
  bg: "#12100e",
  card: "#1b1815",
  line: "#2a251f",
  text: "#f2ece1",
  muted: "#a29786",
  red: "#e5534b",
  amber: "#dda23c",
  green: "#5aa873",
  grey: "#6b6459",
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function pad(n) {
  return n < 10 ? "0" + n : String(n);
}

function istParts(ms) {
  const d = new Date(ms + IST_MS);
  return {
    y: d.getUTCFullYear(),
    mo: d.getUTCMonth(),
    d: d.getUTCDate(),
    h: d.getUTCHours(),
    mi: d.getUTCMinutes(),
    wd: d.getUTCDay(),
  };
}

function startOfDay(ms) {
  return Math.floor((ms + IST_MS) / DAY) * DAY - IST_MS;
}

function weekStart(ms) {
  const s = startOfDay(ms);
  const wd = istParts(s).wd;
  return s - ((wd + 6) % 7) * DAY;
}

function dayLabel(ms) {
  const t = istParts(ms);
  return WEEKDAYS[t.wd] + " " + t.d + " " + MONTHS[t.mo];
}

function timeLabel(ms) {
  const t = istParts(ms);
  const h = t.h % 12 === 0 ? 12 : t.h % 12;
  return h + ":" + pad(t.mi) + (t.h < 12 ? " am" : " pm");
}

function stampLabel(ms) {
  const t = istParts(ms);
  return t.d + " " + MONTHS[t.mo] + ", " + timeLabel(ms);
}

function dayKey(ms) {
  const t = istParts(ms);
  return t.y + "-" + pad(t.mo + 1) + "-" + pad(t.d);
}

function tone(diff, done) {
  if (done) return C.grey;
  if (diff < 0) return C.red;
  if (diff <= 48 * 3600 * 1000) return C.red;
  if (diff <= 7 * DAY) return C.amber;
  return C.green;
}

function chipLabel(diff, done) {
  if (done) return "done";
  const a = Math.abs(diff);
  if (diff < 0) return a < DAY ? "late " + Math.max(1, Math.round(a / 3600000)) + "h" : "late " + Math.ceil(a / DAY) + "d";
  if (a < 3600000) return Math.max(1, Math.round(a / 60000)) + "m";
  if (a < DAY) return Math.max(1, Math.round(a / 3600000)) + "h";
  return Math.floor(a / DAY) + "d";
}

function weekLabel(key, now) {
  const thisWeek = weekStart(now);
  if (key === thisWeek) return "This week";
  if (key === thisWeek + 7 * DAY) return "Next week";
  const a = istParts(key);
  const b = istParts(key + 6 * DAY);
  return a.d + " " + MONTHS[a.mo] + " - " + b.d + " " + MONTHS[b.mo];
}

function Row({ item, now, onPress }) {
  const due = Date.parse(item.due);
  const done = item.state === "done";
  const diff = due - now;
  const color = tone(diff, done);
  const meta = dayLabel(due) + " \u00b7 " + timeLabel(due) + (item.note ? " \u00b7 " + item.note : "");

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [s.row, { borderLeftColor: color }, done && s.rowDone, pressed && { opacity: 0.65 }]}
    >
      <View style={s.rowText}>
        <Text style={[s.title, done && s.titleDone]} numberOfLines={2}>
          {item.title}
        </Text>
        <Text style={s.meta} numberOfLines={2}>
          {meta}
        </Text>
      </View>
      <Text style={[s.chip, { color: color, backgroundColor: color + "26" }]}>{chipLabel(diff, done)}</Text>
    </Pressable>
  );
}

export default function App() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState("today");
  const [sel, setSel] = useState(null);
  const [now, setNow] = useState(Date.now());

  const load = useCallback(async (isRefresh) => {
    if (isRefresh) setRefreshing(true);
    try {
      const res = await fetch(FEED + "?t=" + Date.now(), { cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const json = await res.json();
      setData(json);
      setErr("");
    } catch (e) {
      setErr((e && e.message) || "Could not load deadlines.json");
    } finally {
      setBusy(false);
      setRefreshing(false);
      setNow(Date.now());
    }
  }, []);

  useEffect(() => {
    load(false);
  }, [load]);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);

  const items = (data && data.items) || [];
  const open = useMemo(
    () => items.filter((i) => i.state !== "done").sort((a, b) => Date.parse(a.due) - Date.parse(b.due)),
    [data]
  );
  const done = useMemo(
    () =>
      items
        .filter((i) => i.state === "done")
        .sort((a, b) => Date.parse(b.doneOn || b.due) - Date.parse(a.doneOn || a.due)),
    [data]
  );

  const todayKey = dayKey(now);
  const todays = open.filter((i) => (i.dueDay || dayKey(Date.parse(i.due))) <= todayKey);

  const weeks = useMemo(() => {
    const groups = [];
    open.forEach((i) => {
      const key = weekStart(Date.parse(i.due));
      let g = groups.find((x) => x.key === key);
      if (!g) {
        g = { key: key, items: [] };
        groups.push(g);
      }
      g.items.push(i);
    });
    groups.sort((a, b) => a.key - b.key);
    return groups.map((g) => ({ key: g.key, items: g.items, label: weekLabel(g.key, now) }));
  }, [data, now]);

  const nextOpen = open[0];
  const summary =
    open.length +
    " open" +
    (nextOpen ? " \u00b7 next in " + chipLabel(Date.parse(nextOpen.due) - now, false) : "") +
    (data && data.updated ? " \u00b7 updated " + stampLabel(Date.parse(data.updated)) : "");

  const refresh = () => load(true);

  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" backgroundColor={C.bg} />
      <View style={s.header}>
        <Text style={s.h1}>Deadlines</Text>
        <Text style={[s.summary, err ? { color: C.red } : null]}>
          {err ? "Could not load deadlines.json (" + err + ")" : summary}
        </Text>
        <View style={s.tabs}>
          {[
            ["today", "Today"],
            ["all", "All"],
          ].map(([key, label]) => (
            <Pressable key={key} onPress={() => setTab(key)} style={s.tab}>
              <Text style={[s.tabText, tab === key && s.tabTextOn]}>{label}</Text>
              <View style={[s.tabBar, tab === key && s.tabBarOn]} />
            </Pressable>
          ))}
        </View>
      </View>

      {busy && !data ? (
        <View style={s.center}>
          <ActivityIndicator color={C.amber} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={s.scroll}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={C.amber} />}
        >
          {tab === "today" ? (
            todays.length ? (
              <View style={s.list}>
                {todays.map((i) => (
                  <Row key={i.title + i.due} item={i} now={now} onPress={() => setSel(i)} />
                ))}
              </View>
            ) : (
              <View>
                <Text style={s.empty}>Nothing due today.</Text>
                {nextOpen ? (
                  <Text style={s.emptySub}>
                    Next: {nextOpen.title} in {chipLabel(Date.parse(nextOpen.due) - now, false)}
                  </Text>
                ) : (
                  <Text style={s.emptySub}>Nothing open.</Text>
                )}
              </View>
            )
          ) : (
            <View>
              {weeks.map((w) => (
                <View key={w.key} style={s.group}>
                  <Text style={s.h2}>{w.label}</Text>
                  <View style={s.list}>
                    {w.items.map((i) => (
                      <Row key={i.title + i.due} item={i} now={now} onPress={() => setSel(i)} />
                    ))}
                  </View>
                </View>
              ))}
              {!open.length ? <Text style={s.empty}>Nothing open.</Text> : null}
              {done.length ? (
                <View style={s.group}>
                  <Text style={s.h2}>Done</Text>
                  <View style={s.list}>
                    {done.map((i) => (
                      <Row key={i.title + i.due} item={i} now={now} onPress={() => setSel(i)} />
                    ))}
                  </View>
                </View>
              ) : null}
            </View>
          )}

          <Text style={s.foot}>
            Read-only. Edit deadlines.json to change this list.{"\n"}
            Pull down to refresh.
          </Text>
        </ScrollView>
      )}

      <Modal visible={!!sel} transparent animationType="fade" onRequestClose={() => setSel(null)}>
        <Pressable style={s.backdrop} onPress={() => setSel(null)}>
          <Pressable style={s.sheet} onPress={() => {}}>
            {sel ? (
              <View>
                <Text style={s.detailTitle}>{sel.title}</Text>
                <Text style={s.detailMeta}>
                  {dayLabel(Date.parse(sel.due))} {"\u00b7"} {timeLabel(Date.parse(sel.due))}
                </Text>
                <View style={s.detailLine} />
                <Text style={s.detailLabel}>Due</Text>
                <Text style={s.detailValue}>{dayKey(Date.parse(sel.due))} at {timeLabel(Date.parse(sel.due))} IST</Text>
                <Text style={[s.detailLabel, { marginTop: 14 }]}>Note</Text>
                <Text style={s.detailValue}>{sel.note ? sel.note : "None"}</Text>
                <Text style={[s.detailLabel, { marginTop: 14 }]}>State</Text>
                <Text style={s.detailValue}>
                  {sel.state === "done" ? "Done" + (sel.doneOn ? " on " + sel.doneOn : "") : "Open"}
                </Text>
                <Text style={s.detailFoot}>Read-only. Tap anywhere to close.</Text>
              </View>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  header: { paddingTop: 58, paddingHorizontal: 18, paddingBottom: 0 },
  h1: { color: C.text, fontSize: 27, fontWeight: "700", letterSpacing: -0.5 },
  summary: { color: C.muted, fontSize: 13, marginTop: 7 },
  tabs: { flexDirection: "row", marginTop: 16, borderBottomWidth: 1, borderBottomColor: C.line },
  tab: { marginRight: 22, paddingBottom: 8 },
  tabText: { color: C.muted, fontSize: 14, fontWeight: "600", letterSpacing: 0.2 },
  tabTextOn: { color: C.text },
  tabBar: { height: 2, marginTop: 7, backgroundColor: "transparent" },
  tabBarOn: { backgroundColor: C.amber },
  scroll: { paddingHorizontal: 18, paddingTop: 18, paddingBottom: 40 },
  list: { gap: 8 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.line,
    borderLeftWidth: 3,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  rowDone: { opacity: 0.55 },
  rowText: { flex: 1, minWidth: 0, paddingRight: 10 },
  title: { color: C.text, fontSize: 15.5, fontWeight: "600", letterSpacing: -0.1 },
  titleDone: { textDecorationLine: "line-through", color: C.text },
  meta: { color: C.muted, fontSize: 12.5, marginTop: 4 },
  chip: {
    fontSize: 12.5,
    fontWeight: "700",
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
    overflow: "hidden",
    fontVariant: ["tabular-nums"],
  },
  group: { marginBottom: 22 },
  h2: {
    color: C.muted,
    fontSize: 11.5,
    fontWeight: "600",
    letterSpacing: 1,
    textTransform: "uppercase",
    marginBottom: 10,
  },
  empty: { color: C.text, fontSize: 15, fontWeight: "600" },
  emptySub: { color: C.muted, fontSize: 13, marginTop: 6 },
  foot: { color: C.muted, fontSize: 11.5, textAlign: "center", marginTop: 26, lineHeight: 17 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "center", padding: 22 },
  sheet: { backgroundColor: C.card, borderColor: C.line, borderWidth: 1, borderRadius: 14, padding: 20 },
  detailTitle: { color: C.text, fontSize: 20, fontWeight: "700", letterSpacing: -0.3 },
  detailMeta: { color: C.muted, fontSize: 13, marginTop: 8 },
  detailLine: { height: 1, backgroundColor: C.line, marginVertical: 16 },
  detailLabel: {
    color: C.muted,
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 1,
    textTransform: "uppercase",
    marginBottom: 4,
  },
  detailValue: { color: C.text, fontSize: 14.5, lineHeight: 20 },
  detailFoot: { color: C.muted, fontSize: 11.5, marginTop: 20 },
});
