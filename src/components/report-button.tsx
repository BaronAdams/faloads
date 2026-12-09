import { ProjectToolIcon } from "@/components/project-tool-icon";
import { PdfFontControl } from "@/components/pdf-font-control";
import { useState } from "react";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import {
  reportSteps,
  defaultReportSelection,
  type ReportSelection,
  type ReportDetail,
} from "@/domain/report";
import type { Project } from "@/lib/storage";
import { useWorkspace } from "@/lib/workspace";
import { useDesktopCommands } from "@/lib/desktop-commands";
import { studyAction } from "@/lib/study-events";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "./ui/dialog";
import { IconButton } from "./common";

export function ReportButton({ project }: { project: Project }) {
  const { workspace } = useWorkspace(),
    [open, setOpen] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [phase, setPhase] = useState("");
  const [selection, setSelection] = useState<ReportSelection>(() =>
    defaultReportSelection(project.type, project.data),
  );
  const definitions = reportSteps(project.type, project.data),
    selected = definitions.filter((s) => selection[s.id]),
    defaults = defaultReportSelection(project.type, project.data),
    condensedSteel =
      defaults.longitudinal === "full" && selection.longitudinal === "summary";
  const show = () => {
    if (document.querySelector('[role="dialog"][data-state="open"]')) {
      toast.info(
        "Validez ou fermez le formulaire ouvert avant de préparer la note.",
      );
      return;
    }
    setOpen(true);
    studyAction("report:open");
  };
  useDesktopCommands({ "file:report": show });
  const generate = async (format: "pdf" | "typst" = "pdf") => {
    if (busy || !selected.length) return;
    const invalid = document.querySelector<HTMLInputElement>("input:invalid");
    if (invalid) {
      invalid.reportValidity();
      return;
    }
    setBusy(true);
    setError("");
    setPhase("Actualisation des calculs…");
    try {
      const snapshot = structuredClone(project),
        choices = { ...selection };
      const { prepareReport, saveReportPdf } =
        await import("@/lib/report-export");
      const report = await prepareReport(
        snapshot,
        choices,
        workspace.profile.name,
      );
      if (format === "typst") {
        setPhase("Composition de la source Typst autonome…");
        const [{ generateReportTypst }, { saveArtifact }] = await Promise.all([
          import("@/lib/report-typst"),
          import("@/lib/report-export"),
        ]);
        const source = await generateReportTypst(report);
        if (
          await saveArtifact(
            `${snapshot.name}-note-de-calcul.typ`,
            new TextEncoder().encode(source),
            "text/plain;charset=utf-8",
            "Source Typst",
          )
        ) {
          toast.success(
            "Source Typst exportée. Arial doit être disponible pour sa compilation.",
          );
          setOpen(false);
        }
        return;
      }
      setPhase("Mise en page des expressions et des tableaux…");
      const { generateReportPdf } = await import("@/lib/report-pdf");
      const bytes = await generateReportPdf(report);
      setPhase("Enregistrement du PDF…");
      if (await saveReportPdf(snapshot.name, bytes)) {
        toast.success("Note de calcul PDF générée.");
        setOpen(false);
      }
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "La note n’a pas pu être générée.",
      );
    } finally {
      setBusy(false);
      setPhase("");
    }
  };
  return (
    <>
      <IconButton
        label="Préparer la note de calcul"
        data-tour="report"
        onClick={show}
      >
        <ProjectToolIcon name="report" />
      </IconButton>
      <Dialog
        open={open}
        onOpenChange={(v) => {
          if (!busy) setOpen(v);
        }}
      >
        <DialogContent
          className="report-dialog"
          onEscapeKeyDown={(e) => {
            if (busy) e.preventDefault();
          }}
          onInteractOutside={(e) => {
            if (busy) e.preventDefault();
          }}
        >
          <DialogHeader>
            <DialogTitle>Préparer la note de calcul</DialogTitle>
            <DialogDescription>
              Choisissez les étapes à inclure et leur niveau de détail. Les
              calculs seront refaits à partir des paramètres courants.
            </DialogDescription>
          </DialogHeader>
          <PdfFontControl disabled={busy} onReady={() => setError("")} />
          <div className="report-controls">
            <strong>{selected.length} étape(s) sélectionnée(s)</strong>
            <Button
              size="sm"
              variant="ghost"
              disabled={busy}
              onClick={() =>
                setSelection(defaultReportSelection(project.type, project.data))
              }
            >
              Tout inclure
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={busy}
              onClick={() => setSelection({})}
            >
              Tout retirer
            </Button>
          </div>
          <div className="report-steps">
            {definitions.map((s) => (
              <div className="report-step" key={s.id}>
                <label className="report-step-choice">
                  <input
                    type="checkbox"
                    checked={!!selection[s.id]}
                    disabled={busy}
                    onChange={(e) =>
                      setSelection({
                        ...selection,
                        [s.id]: e.target.checked
                          ? defaults[s.id] || "summary"
                          : false,
                      })
                    }
                  />
                  <span>
                    <strong>{s.title}</strong>
                    <small>{s.description}</small>
                  </span>
                </label>
                <fieldset
                  className="report-detail"
                  disabled={busy || !selection[s.id]}
                  aria-label={`Détail · ${s.title}`}
                >
                  {(
                    [
                      ["summary", "Synthèse"],
                      ["full", "Démarche complète"],
                    ] as const
                  ).map(([value, label]) => (
                    <label key={value}>
                      <input
                        type="radio"
                        name={`detail-${s.id}`}
                        value={value}
                        checked={selection[s.id] === value}
                        onChange={() =>
                          setSelection({
                            ...selection,
                            [s.id]: value as ReportDetail,
                          })
                        }
                      />
                      {label}
                    </label>
                  ))}
                </fieldset>
              </div>
            ))}
          </div>
          {condensedSteel && (
            <div className="report-summary-notice" role="status">
              <p>
                Le chapitre « Dimensionnement à l’ELU » est en mode Synthèse.
                Les formules et leurs applications numériques ne seront pas
                incluses.
              </p>
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() =>
                  setSelection({ ...selection, longitudinal: "full" })
                }
              >
                Détailler le calcul des aciers
              </Button>
            </div>
          )}
          <p className="hint">
            PDF A4 · expressions LaTeX · tableaux paginés · date et heure de
            génération et numéros de page. Les méthodes simplifiées restent
            identifiées comme telles. La source Typst contient les mêmes étapes
            et les dessins vectoriels ; Arial doit être disponible pour la
            compiler.
          </p>
          {error && (
            <p role="alert" className="field-error">
              {error}
            </p>
          )}
          {busy && (
            <div className="report-progress" role="status">
              <LoaderCircle className="animate-spin" />
              {phase}
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => setOpen(false)}
            >
              Annuler
            </Button>
            <Button
              variant="outline"
              disabled={busy || !selected.length}
              onClick={() => void generate("typst")}
            >
              Source Typst
            </Button>
            <Button
              disabled={busy || !selected.length}
              onClick={() => void generate()}
            >
              {busy ? "Génération en cours…" : "Générer le PDF"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
