import { field, pick, check } from "./core.js";
const current = field(
  "current",
  "Current password (if protected)",
  "",
  "password",
);
const password = field("password", "New opening password", "", "password");
const owner = field("owner", "Owner password", "", "password");
const specs = [
  [
    "pdf-unlock",
    "Unlock PDF",
    "Make an unencrypted copy using the current password.",
    [current],
  ],
  [
    "pdf-protect",
    "Protect PDF",
    "Create an AES-256 encrypted PDF with an opening password.",
    [current, password],
  ],
  [
    "pdf-change-password",
    "Change PDF Password",
    "Replace the opening password and save a new encrypted copy.",
    [current, password],
  ],
  [
    "pdf-restrict",
    "Restrict PDF Permissions",
    "Set viewer-enforced printing, editing and copying permissions.",
    [
      current,
      owner,
      field("password", "Opening password (optional)", "", "password"),
      pick("print", "Printing", ["none", "low", "full"]),
      pick("modify", "Editing", [
        "none",
        "assembly",
        "form",
        "annotate",
        "all",
      ]),
      field("extract", "Allow copying text and images", false, "checkbox"),
    ],
  ],
];
export const pdfSecurity = specs.map(([id, title, description, fields]) => ({
  id,
  title,
  description,
  category: "PDF",
  input: "none",
  accept: ["application/pdf", ".pdf"],
  fields,
  async run({ files, values }) {
    check(files.length === 1, "Choose one PDF.");
    if (id === "pdf-protect" || id === "pdf-change-password")
      check(values.password, "Enter a new opening password.");
    if (id === "pdf-restrict") {
      check(values.owner, "Enter an owner password.");
      check(
        values.owner !== values.password,
        "Use different owner and opening passwords.",
      );
    }
    const bytes = await files[0].arrayBuffer();
    const worker = new Worker(
      new URL("./pdf-security-worker.js", import.meta.url),
      { type: "module" },
    );
    try {
      const result = await new Promise((resolve, reject) => {
        worker.onmessage = (e) =>
          e.data.error ? reject(Error(e.data.error)) : resolve(e.data.bytes);
        worker.onerror = () =>
          reject(
            Error("The PDF worker could not finish. Try a smaller document."),
          );
        worker.postMessage({ id, values, bytes }, [bytes]);
      });
      return {
        blob: new Blob([result], { type: "application/pdf" }),
        filename:
          files[0].name.replace(/\.pdf$/i, "") + "-" + id.slice(4) + ".pdf",
      };
    } finally {
      worker.terminate();
    }
  },
}));
