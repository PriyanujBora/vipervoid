function add(parent, tag, props) {
  const el = document.createElement(tag);
  Object.assign(el, props);
  parent.append(el);
  return el;
}
export function statisticsEditor(id) {
  const focus =
    {
      "word-counter": "words",
      "character-counter": "characters",
      "line-counter": "lines",
      "sentence-counter": "sentences",
      "paragraph-counter": "paragraphs",
      "reading-time": "readingSeconds",
    }[id] || "words";
  const labels = {
    words: "Words",
    characters: "Visible characters",
    lines: "Lines",
    sentences: "Sentences",
    paragraphs: "Paragraphs",
    readingSeconds: "Reading time",
    speakingSeconds: "Speaking time",
    excludingWhitespace: "Non-space characters",
    utf8Bytes: "UTF-8 bytes",
    blankLines: "Blank lines",
    longestLine: "Longest line",
  };
  return (el, ctx) => {
    const toolbar = add(el, "div", { className: "button-row" });
    add(toolbar, "button", {
      type: "button",
      className: "button",
      textContent: "Open file",
      onclick: ctx.pickFiles,
    });
    const clear = add(toolbar, "button", {
      type: "button",
      className: "button",
      textContent: "Clear",
    });
    const label = add(el, "label", {
      className: "input-label",
      textContent: "Text to analyze",
    });
    const area = add(label, "textarea", {
      value: ctx.text || "",
      rows: 8,
      placeholder: "Type or paste text",
    });
    area.setAttribute("aria-label", "Text to analyze");
    const speedLabel = add(el, "label", {
      className: "input-label",
      textContent: "Reading speed (words per minute)",
    });
    const speed = add(speedLabel, "input", {
      type: "number",
      min: "10",
      max: "2000",
      value: "225",
    });
    const counts = add(el, "dl", { className: "statistics-counts" }),
      order = [focus, ...Object.keys(labels).filter((k) => k !== focus)],
      outputs = {};
    for (const key of order) {
      const wrap = add(counts, "div", {});
      add(wrap, "dt", { textContent: labels[key] });
      outputs[key] = add(wrap, "dd", { textContent: "—" });
    }
    const reading = add(el, "p", {});
    add(el, "h2", { textContent: "Most frequent words" });
    const frequency = add(el, "ol", { className: "word-frequency" }),
      save = add(el, "button", {
        type: "button",
        className: "button",
        textContent: "Use analysis",
        disabled: true,
      });
    const worker = new Worker(
      new URL("./statistics-worker.js", import.meta.url),
      { type: "module" },
    );
    let report,
      version = 0,
      timer,
      alive = true;
    worker.onerror = () => {
      if (alive)
        ctx.setError("The local text analysis worker could not start.");
    };
    worker.onmessage = ({ data }) => {
      if (!alive || data.version !== version) return;
      if (data.error) {
        ctx.setError(data.error);
        return;
      }
      report = data.report;
      for (const key of order)
        outputs[key].textContent = key.endsWith("Seconds")
          ? Math.floor(report[key] / 60) + "m " + (report[key] % 60) + "s"
          : report[key].toLocaleString();
      reading.textContent = report.readability
        ? report.readability.method +
          " · reading ease " +
          report.readability.readingEase +
          " · grade " +
          report.readability.gradeLevel
        : "";
      frequency.replaceChildren();
      for (const { word, count } of report.frequentWords)
        add(frequency, "li", { textContent: word + " · " + count });
      save.disabled = false;
    };
    function update() {
      version++;
      save.disabled = true;
      clearTimeout(timer);
      ctx.setText(area.value);
      if (!speed.checkValidity() || !speed.value) {
        ctx.setError(
          "Choose a reading speed between 10 and 2,000 words per minute.",
        );
        return;
      }
      ctx.setError("");
      timer = setTimeout(
        () =>
          worker.postMessage({
            version,
            text: area.value,
            options: {
              reading: +speed.value,
              speaking: 130,
              ignoreCommon: true,
            },
          }),
        120,
      );
    }
    area.oninput = speed.oninput = update;
    clear.onclick = () => {
      area.value = "";
      update();
      area.focus();
    };
    save.onclick = () => {
      ctx.setResult({ text: JSON.stringify(report, null, 2) });
      ctx.remember();
    };
    if (ctx.files?.length) {
      const initial = version;
      ctx.files[0]
        .text()
        .then((text) => {
          if (alive && initial === version) {
            area.value = text;
            update();
          }
        })
        .catch((e) => ctx.setError(e.message));
    } else update();
    return () => {
      alive = false;
      clearTimeout(timer);
      worker.terminate();
    };
  };
}
