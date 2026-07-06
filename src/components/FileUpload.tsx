import { useRef, useState } from "react";
import { extractTextFromPdf } from "../utils/pdf";

interface FileUploadProps {
  onDocumentReady: (fileName: string, text: string) => void;
  onClear: () => void;
  activeFileName: string | null;
}

export function FileUpload({ onDocumentReady, onClear, activeFileName }: FileUploadProps) {
  const [status, setStatus] = useState<"idle" | "reading" | "error">("idle");
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    if (file.type !== "application/pdf") {
      setStatus("error");
      return;
    }

    setStatus("reading");
    try {
      const text = await extractTextFromPdf(file);
      onDocumentReady(file.name, text);
      setStatus("idle");
    } catch (err) {
      console.error("Error leyendo el PDF:", err);
      setStatus("error");
    }
  }

  if (activeFileName) {
    return (
      <div className="doc-pill">
        <span className="doc-pill__icon">📄</span>
        <span className="doc-pill__name">{activeFileName}</span>
        <button
          className="doc-pill__remove"
          onClick={() => {
            onClear();
            if (inputRef.current) inputRef.current.value = "";
          }}
          aria-label="Quitar documento"
        >
          ✕
        </button>
      </div>
    );
  }

  return (
    <div className="upload-zone">
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf"
        id="pdf-upload"
        onChange={(e) => handleFile(e.target.files?.[0])}
        hidden
      />
      <label htmlFor="pdf-upload" className="upload-zone__label">
        {status === "reading" ? "Leyendo PDF..." : "+ Subir un PDF para darle contexto"}
      </label>
      {status === "error" && (
        <p className="upload-zone__error">No se pudo leer ese archivo. Probá con otro PDF.</p>
      )}
    </div>
  );
}
