import { configure, decrypt, encrypt } from "@arshad-shah/qpdf-wasm";
import wasmUrl from "@arshad-shah/qpdf-wasm/qpdf.wasm?url";
configure({ wasmUrl });
self.onmessage = async ({ data }) => {
  try {
    const { id, values } = data;
    let bytes = new Uint8Array(data.bytes);
    if (id === "pdf-unlock" || id === "pdf-change-password" || values.current) {
      bytes = (await decrypt(bytes, values.current || "")).bytes;
    }
    if (id !== "pdf-unlock") {
      const permissions =
        id === "pdf-restrict"
          ? {
              print: values.print,
              modify: values.modify,
              extract: !!values.extract,
            }
          : undefined;
      bytes = (
        await encrypt(bytes, {
          userPassword: values.password || "",
          ownerPassword: values.owner || crypto.randomUUID(),
          permissions,
        })
      ).bytes;
    }
    self.postMessage({ bytes }, [bytes.buffer]);
  } catch (e) {
    self.postMessage({
      error:
        e.code === "WRONG_PASSWORD"
          ? "The current password did not open this PDF."
          : e.code === "WASM_ERROR"
            ? "The local PDF engine could not complete the operation."
            : "The PDF could not be rewritten. Check the file and the current password.",
    });
  }
};
