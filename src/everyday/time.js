import { lazyMount } from "../lazy-mount.js";
import { DateTime, Duration } from "luxon";
import { tool, field, num, pick, area, fmt, check, whole } from "./core.js";
const today = () => DateTime.local().toISODate();
const date = (key, label, value = today()) => field(key, label, value, "date");
const instant = field(
  "instant",
  "ISO date and time (with offset)",
  new Date().toISOString().slice(0, 19) + "Z",
);
function parse(s, zone = "utc") {
  const d = DateTime.fromISO(s, { zone, setZone: true });
  check(d.isValid, "Enter a valid ISO date or date and time.");
  return d;
}
function seconds(s) {
  const v = String(s).trim();
  if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
  if (/^\d+:\d{2}(:\d{2})?$/.test(v)) {
    const p = v.split(":").map(Number);
    check(
      p.slice(1).every((x) => x < 60),
      "Minutes and seconds must be below 60.",
    );
    return p.reduce((a, b) => a * 60 + b, 0);
  }
  if (/^P/i.test(v)) {
    let d = Duration.fromISO(v);
    check(d.isValid, "Invalid ISO duration.");
    return d.as("seconds");
  }
  const tokens = [...v.matchAll(/(\d+(?:\.\d+)?)\s*([dhms])/gi)];
  check(
    tokens.length &&
      v.replace(/(\d+(?:\.\d+)?)\s*([dhms])/gi, "").trim() === "",
    "Use 1h 30m, 2:20:00 or a number of seconds.",
  );
  return tokens.reduce(
    (s, m) =>
      s + Number(m[1]) * { d: 86400, h: 3600, m: 60, s: 1 }[m[2].toLowerCase()],
    0,
  );
}
const duration = (s) =>
  Duration.fromMillis(s * 1000)
    .shiftTo("hours", "minutes", "seconds")
    .toISO();
function weekdays(a, b) {
  let days = Math.round(b.diff(a, "days").days);
  if (days < 0) return -weekdays(b, a);
  let count = Math.floor(days / 7) * 5;
  for (let k = 0; k < days % 7; k++)
    if (a.plus({ days: k }).weekday < 6) count++;
  return count;
}
function workingDays({ start, end, holidays, offset }) {
  const a = parse(start),
    b = parse(end);
  check(b >= a, "The end date must be on or after the start date.");
  const skipped = new Set(
    holidays
      .trim()
      .split(/[\s,;]+/)
      .filter(Boolean)
      .map((value) => {
        check(
          /^\d{4}-\d\d-\d\d$/.test(value),
          "Enter each holiday as YYYY-MM-DD.",
        );
        return parse(value).toISODate();
      }),
  );
  let count = weekdays(a, b.plus({ days: 1 }));
  for (const value of skipped) {
    const day = parse(value);
    if (day >= a && day <= b && day.weekday <= 5) count--;
  }
  let destination = a;
  for (let left = Math.abs(whole(offset, -10000, 10000)); left > 0;) {
    destination = destination.plus({ days: Math.sign(offset) });
    if (destination.weekday <= 5 && !skipped.has(destination.toISODate()))
      left--;
  }
  return (
    count +
    " working " +
    (count === 1 ? "day" : "days") +
    " (inclusive)\n" +
    offset +
    " working days from " +
    start +
    "  " +
    destination.toISODate()
  );
}
const range = [
  date("start", "Start date"),
  date("end", "End date", DateTime.local().plus({ months: 1 }).toISODate()),
];
function timeWidget(mode) {
  return (el, ctx) => {
    let running = false,
      total = 0,
      started = 0,
      until = 0,
      session = "Focus",
      round = 0,
      audio;
    const add = (tag, text) => {
      let n = document.createElement(tag);
      n.textContent = text;
      el.append(n);
      return n;
    };
    let label, minutes, rest;
    function minutesField(name, initial) {
      const l = add("label", name + " "),
        n = document.createElement("input");
      n.type = "number";
      n.value = initial;
      n.min = "0.0167";
      n.max = "1440";
      n.step = "any";
      l.append(n);
      return n;
    }
    if (mode !== "stopwatch") {
      minutes = minutesField(
        mode === "pomodoro-timer" ? "Focus minutes" : "Minutes",
        mode === "pomodoro-timer" ? 25 : 5,
      );
      if (mode === "pomodoro-timer") rest = minutesField("Break minutes", 5);
    }
    label = add("p", "");
    const display = add("output", "");
    display.style.cssText =
      "display:block;font-size:clamp(38px,10vw,72px);font-variant-numeric:tabular-nums";
    const start = add("button", "Start"),
      reset = add("button", "Reset"),
      lap = mode === "stopwatch" ? add("button", "Record lap") : null,
      laps = add("ol", "");
    let initialized = false;
    function span() {
      return Number(session === "Break" ? rest?.value : minutes?.value) * 60000;
    }
    function bell() {
      if (!audio) return;
      const oscillator = audio.createOscillator(),
        gain = audio.createGain();
      gain.gain.value = 0.07;
      oscillator.connect(gain).connect(audio.destination);
      oscillator.start();
      gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.35);
      oscillator.stop(audio.currentTime + 0.35);
    }
    function now() {
      return mode === "stopwatch"
        ? running
          ? total + performance.now() - started
          : total
        : running
          ? Math.max(0, until - Date.now())
          : initialized
            ? total
            : span();
    }
    function render() {
      let ms = now();
      if (running && mode !== "stopwatch" && ms <= 0) {
        bell();
        running = false;
        total = 0;
        start.textContent = "Restart";
        label.textContent = "Time is up";
        if (mode === "pomodoro-timer") {
          session = session === "Focus" ? "Break" : "Focus";
          round++;
          start.textContent = "Start " + session.toLowerCase();
          label.textContent =
            session +
            " · " +
            Math.floor((round + 1) / 2) +
            " focus sessions complete";
          initialized = false;
          ms = span();
        }
      }
      const t = Math.max(0, Math.floor((ms || 0) / 1000));
      display.textContent = [
        Math.floor(t / 3600),
        Math.floor(t / 60) % 60,
        t % 60,
      ]
        .map((i) => String(i).padStart(2, "0"))
        .join(":");
      if (mode === "stopwatch")
        display.textContent +=
          "." + String(Math.floor((ms % 1000) / 10)).padStart(2, "0");
      if (lap) lap.disabled = !running;
    }
    start.onclick = () => {
      if (running) {
        total = now();
        running = false;
        start.textContent = "Resume";
      } else {
        if (
          mode !== "stopwatch" &&
          (!Number.isFinite(span()) || span() < 1000 || span() > 86400000)
        ) {
          ctx.setError("Choose a duration from one second to 24 hours.");
          return;
        }
        if (!initialized || (!total && mode !== "stopwatch"))
          total = mode === "stopwatch" ? 0 : span();
        initialized = true;
        started = performance.now();
        until = Date.now() + total;
        running = true;
        start.textContent = "Pause";
        label.textContent = mode === "pomodoro-timer" ? session : "";
        if (mode !== "stopwatch" && !audio && globalThis.AudioContext) {
          audio = new AudioContext();
          audio.resume().catch(() => {});
        }
        ctx.remember();
      }
      render();
    };
    reset.onclick = () => {
      running = false;
      initialized = false;
      total = 0;
      session = "Focus";
      round = 0;
      start.textContent = "Start";
      label.textContent = "";
      laps.replaceChildren();
      render();
    };
    if (lap)
      lap.onclick = () => {
        let n = document.createElement("li");
        n.textContent = display.textContent;
        laps.prepend(n);
      };
    const interval = setInterval(render, mode === "stopwatch" ? 50 : 200);
    render();
    return () => {
      clearInterval(interval);
      audio?.close().catch(() => {});
    };
  };
}
const timeTools = [
  ...["stopwatch", "timer", "pomodoro-timer"].map((id) => ({
    ...tool(id, "Time a session on this device.", [], () => ""),
    mount: timeWidget(id),
  })),
  ...["duration-calculator", "time-calculator"].map((id) =>
    tool(
      id,
      "Add or subtract two durations and convert to ISO 8601.",
      [
        field("a", "First duration", "1h 30m"),
        pick("op", "Operation", ["Add", "Subtract"]),
        field("b", "Second duration", "25m"),
      ],
      ({ a, b, op }) => {
        let s = seconds(a) + (op === "Add" ? 1 : -1) * seconds(b);
        return fmt(s) + " seconds\n" + fmt(s / 60) + " minutes\n" + duration(s);
      },
    ),
  ),
  tool(
    "date-difference",
    "Compare calendar days, weeks and weekdays.",
    range,
    ({ start, end }) => {
      let a = parse(start),
        b = parse(end),
        d = b.diff(a, "days").days;
      return (
        d +
        " days\n" +
        fmt(d / 7) +
        " weeks\n" +
        weekdays(a, b) +
        " weekdays (end excluded)"
      );
    },
  ),
  tool(
    "working-days",
    "Count weekdays in an inclusive range, skip holidays and find the date after a working-day offset.",
    [
      ...range,
      area("holidays", "Holidays to skip, one YYYY-MM-DD per line"),
      num("offset", "Working days to add to start", 5, -10000, 10000),
    ],
    workingDays,
  ),
  tool(
    "add-days",
    "Move a date backwards or forwards.",
    [date("day", "Date"), num("n", "Days to add", 30, -1e6, 1e6)],
    ({ day, n }) =>
      parse(day)
        .plus({ days: whole(n, -1e6, 1e6) })
        .toISODate(),
  ),
  tool(
    "week-number",
    "Find ISO week, week-year, day of year and week boundaries.",
    [date("day", "Date")],
    ({ day }) => {
      let d = parse(day);
      return (
        d.toFormat("kkkk-'W'WW") +
        "\nDay " +
        d.ordinal +
        "\n" +
        d.startOf("week").toISODate() +
        " – " +
        d.endOf("week").toISODate()
      );
    },
  ),
  tool(
    "iso-8601-formatter",
    "Convert an ISO date to UTC, RFC 2822 and epoch seconds.",
    [instant],
    ({ instant }) => {
      let d = parse(instant);
      return (
        d.toUTC().toISO() +
        "\n" +
        d.toRFC2822() +
        "\n" +
        Math.floor(d.toSeconds()) +
        " s"
      );
    },
  ),
  tool(
    "relative-time",
    "Express a date relative to the current moment.",
    [instant],
    ({ instant }) => parse(instant).toRelative(),
  ),
  tool(
    "timezone-converter",
    "Display one instant in two IANA time zones.",
    [
      instant,
      field("a", "First zone", "Asia/Kolkata"),
      field("b", "Second zone", "America/New_York"),
    ],
    ({ instant, a, b }) =>
      [a, b]
        .map((z) => {
          const d = parse(instant).setZone(z);
          check(d.isValid, "Unknown time zone: " + z);
          return z + "  " + d.toFormat("yyyy-LL-dd HH:mm:ss ZZZZ");
        })
        .join("\n"),
  ),
  tool(
    "world-clock",
    "Read current local times in your chosen cities.",
    [
      area(
        "zones",
        "IANA zones, one per line",
        "Asia/Kolkata\nEurope/London\nAmerica/New_York",
      ),
    ],
    ({ zones }) =>
      zones
        .trim()
        .split(/\s+/)
        .map((z) => {
          const d = DateTime.now().setZone(z);
          check(d.isValid, "Unknown time zone: " + z);
          return z + "  " + d.toFormat("ccc, dd LLL · HH:mm:ss ZZZZ");
        })
        .join("\n"),
  ),
  tool(
    "unix-timestamp",
    "Convert epoch seconds or milliseconds into UTC.",
    [
      field("value", "Epoch (leave empty for now)", ""),
      pick("unit", "Unit", ["Seconds", "Milliseconds"]),
    ],
    ({ value, unit }) => {
      let n =
        value.trim() === ""
          ? Date.now()
          : Number(value) * (unit === "Seconds" ? 1000 : 1);
      const d = DateTime.fromMillis(n, { zone: "utc" });
      check(d.isValid, "Invalid epoch.");
      return Math.floor(n / 1000) + " s\n" + n + " ms\n" + d.toISO();
    },
  ),
  tool(
    "countdown-timer",
    "See time remaining until a calendar instant.",
    [instant],
    ({ instant }) => {
      let s = (parse(instant).toMillis() - Date.now()) / 1000;
      return (
        duration(Math.floor(Math.abs(s))) + (s < 0 ? " elapsed" : " remaining")
      );
    },
  ),
  tool(
    "age-calculator",
    "Calculate calendar age and the next birthday.",
    [date("birth", "Date of birth", "1995-04-12"), date("asof", "As of")],
    ({ birth, asof }) => {
      const a = parse(birth),
        b = parse(asof);
      check(b >= a, "The comparison date precedes birth.");
      const d = b.diff(a, ["years", "months", "days"]).toObject();
      let next = a.set({ year: b.year });
      if (next < b) next = next.plus({ years: 1 });
      return (
        d.years +
        " years, " +
        d.months +
        " months, " +
        d.days +
        " days\nNext birthday  " +
        next.toISODate()
      );
    },
  ),
  tool(
    "pace-calculator",
    "Calculate average running pace and equivalent race times at that pace.",
    [
      num("km", "Distance (km)", 5, 0.001),
      field("elapsed", "Elapsed time (hh:mm:ss)", "00:25:00"),
    ],
    ({ km, elapsed }) => {
      let s = seconds(elapsed);
      check(s > 0, "Elapsed time must be positive.");
      return (
        duration(s / km) +
        " per km\nSpeed  " +
        fmt((3600 * km) / s) +
        " km/h\n10 km  " +
        duration((10 * s) / km) +
        "\nMarathon  " +
        duration((42.195 * s) / km)
      );
    },
  ),
  tool(
    "bmi-calculator",
    "Calculate adult BMI from height and weight.",
    [
      pick("units", "Units", [
        "Kilograms and centimetres",
        "Pounds and inches",
      ]),
      num("kg", "Weight in selected units", 70, 0.01),
      num("cm", "Height in selected units", 175, 1),
    ],
    ({ kg, cm, units }) =>
      "BMI  " +
      (
        (units === "Pounds and inches" ? kg * 0.45359237 : kg) /
        ((units === "Pounds and inches" ? cm * 2.54 : cm) / 100) ** 2
      ).toFixed(1) +
      " kg/m²\nAdult screening measure. Individual health assessment requires additional information.",
  ),
  tool(
    "calorie-calculator",
    "Estimate daily energy expenditure using the Mifflin–St Jeor adult equation.",
    [
      num("kg", "Weight (kg)", 70, 1),
      num("cm", "Height (cm)", 175, 1),
      num("age", "Age (years)", 30, 19, 78),
      pick("sex", "Equation coefficient", ["Female", "Male"]),
      pick("schedule", "Activity level", [
        "Custom multiplier",
        "Sedentary",
        "Light",
        "Moderate",
        "Very active",
        "Extra active",
      ]),
      num("activity", "Custom activity multiplier", 1.2, 1, 3),
    ],
    ({ kg, cm, age, sex, activity, schedule }) => {
      const factor =
        {
          Sedentary: 1.2,
          Light: 1.375,
          Moderate: 1.55,
          "Very active": 1.725,
          "Extra active": 1.9,
        }[schedule] ?? activity;
      const r = 10 * kg + 6.25 * cm - 5 * age + (sex === "Female" ? -161 : 5);
      check(r > 0, "Check the height, weight and age.");
      return (
        "Estimated resting energy  " +
        Math.round(r) +
        " kcal/day\nWith your activity multiplier  " +
        Math.round(r * factor) +
        " kcal/day"
      );
    },
  ),
];

export const time = timeTools.map((t) =>
  ["duration-calculator", "time-calculator"].includes(t.id)
    ? {
        ...t,
        description:
          "Add or subtract durations, adjust each row and read the running total.",
        mount: lazyMount(() =>
          import("./calendar-editors.js").then((module) =>
            module.durationEditor(seconds, duration),
          ),
        ),
      }
    : ["world-clock", "timezone-converter"].includes(t.id)
      ? {
          ...t,
          mount: lazyMount(() =>
            import("./calendar-editors.js").then((module) => module.zoneEditor),
          ),
        }
      : t.id === "countdown-timer"
        ? {
            ...t,
            mount: lazyMount(() =>
              import("./calendar-editors.js").then(
                (module) => module.countdownEditor,
              ),
            ),
          }
        : t,
);
