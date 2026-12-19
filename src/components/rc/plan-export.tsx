import { TitleBlockFields } from "./documentation-fields";
import type {
  RCDocumentation,
  TitleBlockData,
} from "@/domain/rc/documentation";
import { Input } from "@/components/ui/input";
import { ProjectToolIcon } from "@/components/project-tool-icon";
import { PdfFontControl } from "@/components/pdf-font-control";
import { useState } from "react";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import type { RCModel } from "@/domain/rc/model";
import type { RCResult } from "@/lib/rc-engine";
import { rcPlans, planTikz } from "@/domain/rc/plans";
import { useWorkspace } from "@/lib/workspace";
import { IconButton } from "@/components/common";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
export function RCPlanExport({
  model,
  result,
  name,
  onDocumentationChange,
}: {
  model: RCModel;
  result?: RCResult;
  name: string;
  onDocumentationChange?: (value: RCDocumentation) => void;
}) {
  const { workspace } = useWorkspace();
  const [open, setOpen] = useState(false),
    [selected, setSelected] = useState(0),
    [completePdf, setCompletePdf] = useState(true),
    [format, setFormat] = useState<"pdf" | "dxf" | "tex">("pdf"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [titleBlock, setTitleBlock] = useState<TitleBlockData>(
    model.documentation?.titleBlock ?? {},
  );
  const planModel = {
    ...model,
    documentation: { ...model.documentation, titleBlock },
  };
  const rawPlans = result
    ? rcPlans(
        {
          ...model,
          documentation: {
            ...model.documentation,
            titleBlock: {
              ...model.documentation?.titleBlock,
              sheets: undefined,
            },
          },
        },
        result,
        {
          project: name,
          author: workspace.profile.name,
          date: new Intl.DateTimeFormat("fr-FR", { dateStyle: "short" }).format(
            new Date(),
          ),
        },
      )
    : [];
  const plans = result
    ? rcPlans(planModel, result, {
        project: name,
        author: workspace.profile.name,
        date: new Intl.DateTimeFormat("fr-FR", { dateStyle: "short" }).format(
          new Date(),
        ),
      })
    : [];
  const plan = plans[selected] ?? plans[0];
  const generate = async () => {
    if (!plan || busy) return;
    setBusy(true);
    setError("");
    try {
      let bytes: Uint8Array;
      if (format === "dxf") {
        const { planDxf } = await import("@/domain/rc/plan-dxf");
        bytes = new TextEncoder().encode(planDxf(plan));
      } else if (format === "tex")
        bytes = new TextEncoder().encode(planTikz(plan, true));
      else {
        const { generateReportPdf } = await import("@/lib/report-pdf");
        bytes = await generateReportPdf(
          {
            project: name,
            type: model.kind === "rc-column" ? "Poteau BA" : "Poutre BA",
            author: workspace.profile.name,
            generatedAt: new Date().toISOString(),
            method: "EN 1992-1-1",
            sections: [
              {
                id: "plan",
                title: plan.title,
                detail: "full",
                blocks: (completePdf ? plans : [plan]).map((plan) => ({
                  kind: "plan" as const,
                  plan,
                })),
              },
            ],
          },
          true,
        );
      }
      const { saveArtifact } = await import("@/lib/report-export");
      if (
        await saveArtifact(
          `${name}-${format === "pdf" && completePdf ? "ferraillage-complet" : plan.number}.${format}`,
          bytes,
          format === "pdf" ? "application/pdf" : "text/plain",
          `Plan ${format.toUpperCase()}`,
        )
      ) {
        onDocumentationChange?.({ ...model.documentation, titleBlock });
        toast.success("Plan exporté et cartouche enregistré.");
        setOpen(false);
      }
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Le plan n’a pas pu être exporté.",
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <IconButton
        label="Exporter le plan de ferraillage"
        onClick={() => {
          if (!result) {
            toast.info(
              "Lancez le calcul pour exporter le plan correspondant aux données actuelles.",
            );
            return;
          }
          setTitleBlock(structuredClone(model.documentation?.titleBlock ?? {}));
          setSelected(0);
          setError("");
          setOpen(true);
        }}
      >
        <ProjectToolIcon name="plan" />
      </IconButton>
      <Dialog
        open={open}
        onOpenChange={(v) => {
          if (!busy) setOpen(v);
        }}
      >
        <DialogContent
          className="desktop-detail-dialog rc-export-dialog"
          onEscapeKeyDown={(e) => {
            if (busy) e.preventDefault();
          }}
          onInteractOutside={(e) => {
            if (busy) e.preventDefault();
          }}
        >
          <DialogHeader>
            <DialogTitle>Exporter le plan de ferraillage</DialogTitle>
            <DialogDescription>
              A4 paysage avec cartouche, cotes et repères d’aciers. Sélectionnez
              la planche à modifier ou à exporter séparément.
            </DialogDescription>
          </DialogHeader>
          <PdfFontControl disabled={busy} onReady={() => setError("")} />
          <div
            className="rc-plan-list"
            role="group"
            aria-label="Planche à exporter"
          >
            {plans.map((p, i) => (
              <Button
                key={p.number}
                variant={i === selected ? "secondary" : "ghost"}
                aria-pressed={i === selected}
                onClick={() => setSelected(i)}
                disabled={busy}
              >
                <span>{p.number}</span>
                {p.title}
              </Button>
            ))}
          </div>
          <details className="rc-form-group">
            <summary>Modifier le cartouche</summary>
            <TitleBlockFields
              value={titleBlock}
              disabled={busy}
              onChange={setTitleBlock}
            />
            <div className="form-grid">
              {(["number", "title"] as const).map((field) => (
                <label className="field" key={field}>
                  <span>
                    {field === "number"
                      ? "Numéro de la planche"
                      : "Intitulé de la planche"}
                  </span>
                  <Input
                    aria-label={
                      field === "number"
                        ? "Numéro de la planche"
                        : "Intitulé de la planche"
                    }
                    value={
                      titleBlock.sheets?.[rawPlans[selected]?.number]?.[
                        field
                      ] ??
                      (field === "number"
                        ? rawPlans[selected]?.number
                        : rawPlans[selected]?.title) ??
                      ""
                    }
                    disabled={busy}
                    maxLength={field === "number" ? 40 : 160}
                    onChange={(e) => {
                      const raw = rawPlans[selected];
                      if (!raw) return;
                      setTitleBlock((v) => ({
                        ...v,
                        sheets: {
                          ...v.sheets,
                          [raw.number]: {
                            number: raw.number,
                            title: raw.title,
                            ...v.sheets?.[raw.number],
                            [field]: e.target.value,
                          },
                        },
                      }));
                    }}
                  />
                </label>
              ))}
            </div>
            <p className="hint">
              Le cartouche est enregistré avec le projet après un export réussi.
              Annuler conserve les informations précédentes.
            </p>
          </details>
          <fieldset className="rc-export-formats">
            <legend>Format du fichier</legend>
            {(["pdf", "dxf", "tex"] as const).map((f) => (
              <label key={f}>
                <input
                  type="radio"
                  name="plan-format"
                  value={f}
                  checked={format === f}
                  onChange={() => setFormat(f)}
                  disabled={busy}
                />
                {f === "pdf"
                  ? "PDF vectoriel"
                  : f === "dxf"
                    ? "DXF · dessin modifiable"
                    : "Source LaTeX / TikZ"}
              </label>
            ))}
          </fieldset>
          {format === "pdf" && (
            <label className="rc-toggle">
              <input
                type="checkbox"
                checked={completePdf}
                disabled={busy}
                onChange={(e) => setCompletePdf(e.target.checked)}
              />
              <span>
                Toutes les planches dans le même PDF (dessins et nomenclatures)
              </span>
            </label>
          )}
          <p className="hint">
            {plan?.scale}. Longueurs en m, sections et espacements en cm,
            diamètres et enrobage en mm. Les plans restent des plans de principe
            ; les détails d’exécution sont à confirmer.
          </p>
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => setOpen(false)}
            >
              Annuler
            </Button>
            <Button onClick={() => void generate()} disabled={busy || !plan}>
              {busy && <LoaderCircle className="animate-spin" />}
              {busy
                ? "Composition du plan…"
                : `Exporter ${format.toUpperCase()}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
