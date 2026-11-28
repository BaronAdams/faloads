import { useEffect, useRef, useState } from "react";
import { Button } from "./ui/button";
import { arialFonts, importArial } from "@/lib/arial-fonts";
export function PdfFontControl({
  disabled = false,
  onReady,
}: {
  disabled?: boolean;
  onReady?: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<"checking" | "ready" | "missing">(
      "checking",
    ),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    void arialFonts()
      .then(() => {
        if (live) setStatus("ready");
      })
      .catch(() => {
        if (live) setStatus("missing");
      });
    return () => {
      live = false;
    };
  }, []);
  return (
    <div
      className="pdf-font-control"
      style={{ fontSize: 12, display: "grid", gap: 8 }}
    >
      <p className="hint">
        {status === "ready"
          ? "Police PDF : Arial."
          : status === "checking"
            ? "Vérification de la police Arial…"
            : "Arial est absente de cet appareil. Importez les fichiers normal, gras, italique et gras italique depuis une installation que vous pouvez utiliser."}
      </p>
      {status === "missing" && (
        <>
          <input
            ref={input}
            className="sr-only"
            type="file"
            accept=".ttf,.otf"
            multiple
            aria-label="Fichiers de la famille Arial"
            disabled={disabled || busy}
            onChange={async (e) => {
              if (!e.target.files) return;
              setBusy(true);
              setError("");
              try {
                await importArial(e.target.files);
                setStatus("ready");
                onReady?.();
              } catch (cause) {
                setError(
                  cause instanceof Error ? cause.message : "Import impossible.",
                );
              } finally {
                setBusy(false);
                e.target.value = "";
              }
            }}
          />
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={disabled || busy}
            onClick={() => input.current?.click()}
          >
            {busy ? "Import d’Arial…" : "Importer la famille Arial"}
          </Button>
          <p className="hint">
            Les polices restent enregistrées sur cet appareil.
          </p>
        </>
      )}
      {error && (
        <p role="alert" className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}
