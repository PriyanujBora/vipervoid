import { DateTime } from "luxon";
export function durationEditor(parse, format) {
  return (el, ctx) => {
    const rows = node("div", { className: "duration-list" }, el);
    const answer = node("output", { className: "conversion-answer" }, el);
    const actions = node("div", { className: "button-row" }, el);
    const add = node(
      "button",
      { type: "button", className: "button", textContent: "Add duration" },
      actions,
    );
    const save = node(
      "button",
      {
        type: "button",
        className: "button primary",
        textContent: "Use result",
      },
      actions,
    );
    function update() {
      let total = 0;
      try {
        for (const [index, row] of [...rows.children].entries()) {
          const value = row.querySelector("input"),
            operator = row.querySelector("select");
          value.setAttribute("aria-label", "Duration " + (index + 1));
          operator.setAttribute(
            "aria-label",
            "Operation for duration " + (index + 1),
          );
          total +=
            parse(value.value || "0") *
            (operator.value === "Subtract" ? -1 : 1);
        }
        answer.value = total + " seconds · " + format(total);
        save.disabled = false;
      } catch (err) {
        answer.value = err.message;
        save.disabled = true;
      }
    }
    function append(value = "0m", sign = "Add") {
      const row = node("div", { className: "duration-row" }, rows);
      const operator = control(row, "Operation", "select", {});
      for (const option of ["Add", "Subtract"])
        node("option", { value: option, textContent: option }, operator);
      operator.value = sign;
      const duration = control(row, "Duration", "input", {
        type: "text",
        placeholder: "1h 30m",
        value,
      });
      const remove = node(
        "button",
        { type: "button", className: "button", textContent: "Remove" },
        row,
      );
      remove.onclick = () => {
        row.remove();
        update();
      };
      duration.oninput = operator.onchange = update;
      update();
      return duration;
    }
    append("1h");
    append("30m");
    append("15m", "Subtract");
    add.onclick = () => append().focus();
    save.onclick = () => {
      ctx.setResult({ text: answer.value });
      ctx.remember();
    };
  };
}
const node = (tag, props, parent) => {
  const n = document.createElement(tag);
  Object.assign(n, props);
  parent.append(n);
  return n;
};
function control(parent, label, tag, props) {
  const l = node(
    "label",
    { textContent: label, className: "input-label" },
    parent,
  );
  const n = node(tag, props, l);
  n.setAttribute("aria-label", label);
  return n;
}
export function zoneEditor(el, ctx) {
  const available = [
    ...new Set([
      "UTC",
      Intl.DateTimeFormat().resolvedOptions().timeZone,
      "Asia/Kolkata",
      ...(Intl.supportedValuesOf?.("timeZone") ?? [
        "America/New_York",
        "Europe/London",
        "Asia/Tokyo",
        "Australia/Sydney",
        "Asia/Shanghai",
        "Europe/Paris",
        "America/Los_Angeles",
      ]),
    ]),
  ].sort();
  const grid = node("div", { className: "field-grid" }, el),
    from = control(grid, "Input time zone", "select", {}),
    date = control(grid, "Date and time", "input", { type: "datetime-local" }),
    to = control(grid, "Add a time zone", "select", {}),
    add = node(
      "button",
      { textContent: "Add zone", type: "button", className: "button" },
      grid,
    );
  for (const zone of available)
    for (const n of [from, to])
      node("option", { value: zone, textContent: zone }, n);
  from.value = Intl.DateTimeFormat().resolvedOptions().timeZone;
  date.value = DateTime.local().toFormat("yyyy-LL-dd'T'HH:mm");
  to.value = "Australia/Sydney";
  const ambiguity = control(grid, "Occurrence of repeated time", "select", {});
  ambiguity.parentElement.hidden = true;
  const table = node("div", { className: "zone-list" }, el),
    zones = new Set([
      "UTC",
      "America/New_York",
      "Europe/London",
      "Asia/Kolkata",
      "Asia/Tokyo",
    ]);
  const use = node(
    "button",
    {
      textContent: "Use UTC result",
      type: "button",
      className: "button primary",
    },
    el,
  );
  function selected() {
    const wall = DateTime.fromISO(date.value, { zone: from.value });
    if (
      !wall.isValid ||
      wall.toFormat("yyyy-LL-dd'T'HH:mm") !== date.value.slice(0, 16)
    )
      return [];
    return wall
      .getPossibleOffsets()
      .sort((a, b) => a.toMillis() - b.toMillis());
  }
  function draw() {
    const choices = selected();
    const previous = ambiguity.value;
    ambiguity.replaceChildren();
    for (const item of choices)
      node(
        "option",
        {
          value: item.toISO(),
          textContent:
            item.offsetNameShort + " (UTC" + item.toFormat("ZZ") + ")",
        },
        ambiguity,
      );
    if (choices.some((x) => x.toISO() === previous)) ambiguity.value = previous;
    ambiguity.parentElement.hidden = choices.length < 2;
    const d = choices.find((x) => x.toISO() === ambiguity.value);
    use.disabled = !d;
    table.replaceChildren();
    if (!d) {
      table.textContent = date.value
        ? "This local time does not exist in the selected zone. Choose another time."
        : "Enter a valid date and time.";
      return;
    }
    for (const z of zones) {
      const row = node("div", { className: "zone-row" }, table);
      node("span", { textContent: z }, row);
      node(
        "strong",
        { textContent: d.setZone(z).toFormat("ccc, dd LLL · HH:mm ZZZZ") },
        row,
      );
      const rm = node(
        "button",
        { textContent: "Remove", className: "button", type: "button" },
        row,
      );
      rm.setAttribute("aria-label", "Remove " + z);
      rm.onclick = () => {
        zones.delete(z);
        draw();
      };
    }
  }
  add.onclick = () => {
    zones.add(to.value);
    draw();
  };
  date.oninput = from.onchange = ambiguity.onchange = draw;
  use.onclick = () => {
    const d = selected().find((x) => x.toISO() === ambiguity.value);
    if (d) {
      ctx.setResult({ text: d.toUTC().toISO() });
      ctx.remember();
    } else ctx.setError("Enter a valid date and time.");
  };
  draw();
}
export function countdownEditor(el, ctx) {
  const grid = node("div", { className: "field-grid" }, el),
    label = control(grid, "Event", "input", { type: "text", value: "" }),
    target = control(grid, "Date and time", "input", {
      type: "datetime-local",
      value: DateTime.local().plus({ days: 1 }).toFormat("yyyy-LL-dd'T'HH:mm"),
    }),
    value = node("output", { className: "conversion-answer" }, el);
  function draw() {
    const date = DateTime.fromISO(target.value);
    if (!date.isValid) {
      value.value = "Enter a valid date and time.";
      return;
    }
    const ticks = Math.round(date.diffNow("seconds").seconds),
      s = Math.abs(ticks),
      delta =
        Math.floor(s / 86400) +
        "d " +
        Math.floor((s % 86400) / 3600) +
        "h " +
        Math.floor((s % 3600) / 60) +
        "m " +
        (s % 60) +
        "s";
    value.value =
      (label.value.trim() ? label.value.trim() + " · " : "") +
      delta +
      (ticks < 0 ? " elapsed" : " remaining");
  }
  const use = node(
    "button",
    {
      textContent: "Use current countdown",
      type: "button",
      className: "button",
    },
    el,
  );
  use.onclick = () => {
    draw();
    ctx.setResult({ text: value.value });
    ctx.remember();
  };
  grid.oninput = draw;
  const timer = setInterval(draw, 500);
  draw();
  return () => clearInterval(timer);
}
