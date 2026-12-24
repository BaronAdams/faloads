import type { ComponentProps } from "react";
import { ProjectToolIcon } from "@/components/project-tool-icon";
import { projectMaterialFilter } from "@/components/project-icon-palette";
import { compactNumber } from "@/lib/compact-number";
import { useProjectAutosave } from "@/lib/use-project-autosave";
import { ReportButton } from "./report-button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "./ui/dialog";
import { useCompactViewport } from "@/lib/runtime";
import { desktopCommand, useDesktopCommands } from "@/lib/desktop-commands";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "./ui/dropdown-menu";
import { studyAction } from "@/lib/study-events";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAppTheme as useTheme } from "@/lib/theme";
import {
  ArrowLeft,
  Pencil,
  CircleHelp,
  ChevronDown,
  Download,
  LoaderCircle,
  Save,
  TriangleAlert,
  Ellipsis,
  LockKeyhole,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "./ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "./ui/card";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "./ui/accordion";
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip";
import { useWorkspace } from "@/lib/workspace";
import { fmt, uid } from "@/lib/utils";
import { exportJson, type Project } from "@/lib/storage";
import { typeInfo, type ProjectType } from "@/domain/projects";
export function IconButton({
  label,
  children,
  ...props
}: { label: string; children: ReactNode } & React.ComponentProps<
  typeof Button
>) {
  const [placement, setPlacement] = useState<{
    project: boolean;
    side: "top" | "bottom";
    align: "start" | "center" | "end";
    maxWidth?: number;
  }>({ project: false, side: "top", align: "center" });
  const positionTooltip = (button: HTMLButtonElement) => {
    if (!button.closest(".project-header")) return;
    const box = button.getBoundingClientRect(),
      grid = button
        .closest(".ribbon-fields, .project-actions")
        ?.getBoundingClientRect(),
      start = box.left + box.width / 2 < window.innerWidth / 2;
    setPlacement({
      project: true,
      side:
        grid && box.top + box.height / 2 > grid.top + grid.height / 2 + 1
          ? "bottom"
          : "top",
      align: start ? "start" : "end",
      maxWidth: Math.max(
        48,
        start ? window.innerWidth - box.left - 8 : box.right - 8,
      ),
    });
  };
  return (
    <Tooltip delayDuration={350} disableHoverableContent>
      <TooltipTrigger asChild>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          aria-label={label}
          {...props}
          onPointerEnter={(event) => {
            positionTooltip(event.currentTarget);
            props.onPointerEnter?.(event);
          }}
          onFocus={(event) => {
            positionTooltip(event.currentTarget);
            props.onFocus?.(event);
          }}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent
        side={placement.side}
        align={placement.align}
        sideOffset={placement.project ? 4 : 0}
        avoidCollisions={!placement.project}
        hideArrow={placement.project}
        className={placement.project ? "project-header-tooltip" : undefined}
        style={placement.project ? { maxWidth: placement.maxWidth } : undefined}
      >
        {label}
      </TooltipContent>
    </Tooltip>
  );
}
export function ProjectIcon({
  type,
  size = 64,
}: {
  type: ProjectType;
  size?: number;
}) {
  const { resolvedTheme } = useTheme();
  const t = typeInfo(type);
  const theme = resolvedTheme === "light" ? "light" : "dark";
  return (
    <img
      className="project-icon"
      src={`/project-icons/${t.icon}-${theme}.${type === "tie" || type === "ground-slab" ? "svg" : "png"}`}
      style={{ filter: projectMaterialFilter(type, theme) }}
      width={size}
      height={size}
      alt=""
      draggable={false}
    />
  );
}
export function Panel({
  title,
  description,
  children,
  action,
  className = "",
}: {
  title?: string;
  description?: string;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <Card className={className}>
      {title && (
        <CardHeader className="panel-header">
          <div>
            <CardTitle>
              <h2>{title}</h2>
            </CardTitle>
            {description && <CardDescription>{description}</CardDescription>}
          </div>
          {action}
        </CardHeader>
      )}
      <CardContent>{children}</CardContent>
    </Card>
  );
}
export function Disclosure({
  title,
  children,
  defaultOpen = false,
}: {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <Accordion
      type="single"
      collapsible
      defaultValue={defaultOpen ? "content" : undefined}
    >
      <AccordionItem value="content" className="border-0">
        <AccordionTrigger>{title}</AccordionTrigger>
        <AccordionContent>{children}</AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
export function Choice({
  label,
  value,
  options,
  onChange,
  disabled = false,
}: {
  label: string;
  value: string;
  options: (string | { value: string; label: string })[];
  onChange: (v: string) => void;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="field">
      <Label htmlFor={id} title={typeof label === "string" ? label : undefined}>
        {label}
      </Label>
      <Select
        disabled={disabled}
        value={value}
        onValueChange={(v) => {
          onChange(v);
          studyAction("input:edited");
        }}
      >
        <SelectTrigger id={id}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => {
            const v = typeof o === "string" ? o : o.value,
              l = typeof o === "string" ? o : o.label;
            return (
              <SelectItem key={v} value={v}>
                {l}
              </SelectItem>
            );
          })}
        </SelectContent>
      </Select>
    </div>
  );
}
export function Numeric({
  label,
  value,
  onChange,
  unit,
  min = 0,
  max = 1e9,
  step,
  disabled = false,
  labelColor,
  compact = false,
  shortLabel,
  readOnly = false,
  errorMessage,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  labelColor?: string;
  compact?: boolean;
  shortLabel?: string;
  readOnly?: boolean;
  errorMessage?: string;
}) {
  const id = useId(),
    [text, setText] = useState(
      compact ? compactNumber(value) : String(value).replace(".", ","),
    ),
    [invalid, setInvalid] = useState(false),
    ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (readOnly || document.activeElement !== ref.current) {
      setText(compact ? compactNumber(value) : String(value).replace(".", ","));
      setInvalid(false);
      ref.current?.setCustomValidity("");
    }
  }, [value, compact, readOnly]);
  return (
    <div className="field">
      <Label htmlFor={id} title={typeof label === "string" ? label : undefined}>
        {labelColor && (
          <i
            className="field-swatch"
            style={{ background: labelColor }}
            aria-hidden="true"
          />
        )}
        {shortLabel ?? label}
        {readOnly && (
          <LockKeyhole
            className="numeric-auto-indicator"
            size={13}
            aria-hidden="true"
          />
        )}
      </Label>
      <div className="number-input">
        <Input
          ref={ref}
          errorMessage={errorMessage}
          aria-label={label}
          title={`${value}${unit ? ` ${unit}` : ""}`}
          data-compact-number={compact || undefined}
          onFocus={() => {
            if (compact && !invalid) setText(String(value).replace(".", ","));
          }}
          onBlur={() => {
            if (compact && !invalid) setText(compactNumber(value));
          }}
          id={id}
          inputMode="decimal"
          value={text}
          required
          disabled={disabled}
          readOnly={readOnly}
          aria-description={
            readOnly
              ? "Dimension calculée automatiquement, en lecture seule."
              : undefined
          }
          aria-invalid={invalid}
          onChange={(e) => {
            const t = e.target.value;
            setText(t);
            const n = Number(t.trim().replace(",", "."));
            const valid =
              t.trim() !== "" && Number.isFinite(n) && n >= min && n <= max;
            setInvalid(!valid);
            e.target.setCustomValidity(
              valid ? "" : `Valeur attendue entre ${min} et ${max}`,
            );
            if (valid) {
              onChange(n);
              studyAction("input:edited");
            }
          }}
          step={step}
        />
        {unit && <span>{unit}</span>}
      </div>
    </div>
  );
}
export function Metric({
  label,
  value,
  unit = "",
  tone = "",
}: {
  label: string;
  value: number | string;
  unit?: string;
  tone?: string;
}) {
  return (
    <div className={`metric ${tone}`}>
      <span>{label}</span>
      <div>
        <strong className={typeof value === "number" ? "mono" : ""}>
          {typeof value === "number" ? fmt(value) : value}
        </strong>
        <small>{unit}</small>
      </div>
    </div>
  );
}
export function Notice({
  children,
  danger = false,
}: {
  children: ReactNode;
  danger?: boolean;
}) {
  return (
    <div
      className={`notice ${danger ? "danger" : ""}`}
      role={danger ? "alert" : undefined}
    >
      <TriangleAlert size={16} />
      <div>{children}</div>
    </div>
  );
}
export function ProjectHeader({
  type,
  project,
  data,
  name,
  setName,
  extra,
  toolbar,
  tools,
  workbench = false,
  flowActions = false,
  hideBack = false,
  trailingToolbar,
  reportOptions,
}: {
  type: ProjectType;
  project?: Project;
  data: unknown;
  name: string;
  setName: (v: string) => void;
  extra?: ReactNode;
  toolbar?: ReactNode;
  tools?: ReactNode;
  workbench?: boolean;
  flowActions?: boolean;
  hideBack?: boolean;
  trailingToolbar?: ReactNode;
  reportOptions?: Omit<ComponentProps<typeof ReportButton>, "project">;
}) {
  const location = useLocation();
  const compact = useCompactViewport();
  const extraRef = useRef<HTMLDivElement>(null);
  const initialName = location.state?.newStudyName as string | undefined;
  const nav = useNavigate(),
    { saveProject, temporary } = useWorkspace(),
    [saving, setSaving] = useState(false),
    [saved, setSaved] = useState(false),
    [naming, setNaming] = useState(!project && !initialName),
    [created, setCreated] = useState(!!project || !!initialName),
    [nameDraft, setNameDraft] = useState(project?.name ?? "");
  useEffect(() => {
    if (initialName) {
      if (!project) setName(initialName);
      const frame = requestAnimationFrame(() => studyAction("name:created"));
      return () => cancelAnimationFrame(frame);
    }
  }, []);
  useEffect(() => setSaved(false), [data, name]);
  const automatic = useProjectAutosave(project, name, data);
  const save = async () => {
    const invalid = document.querySelector<HTMLInputElement>("input:invalid");
    if (invalid) {
      invalid.reportValidity();
      return;
    }
    if (!name.trim()) return toast.error("Donnez un nom à votre projet.");
    setSaving(true);
    try {
      if (project) {
        if (await automatic.save()) {
          setSaved(true);
          toast.success("Projet enregistré sur cet appareil.");
        } else toast.error("Enregistrement impossible. Réessayez.");
        return;
      }
      const p = {
        id: uid(),
        name: name.trim(),
        type,
        updatedAt: new Date().toISOString(),
        data,
      };
      await saveProject(p);
      setSaved(true);
      studyAction("project:saved");
      toast.success("Projet enregistré sur cet appareil.");
      if (!project) nav(`/project/${p.id}`, { replace: true });
    } catch (e) {
      toast.error(
        e instanceof Error ? e.message : "Enregistrement impossible.",
      );
    } finally {
      setSaving(false);
    }
  };
  const exportStudy = () =>
    void exportJson(`${name || type}.calisigma.json`, {
      format: "structcalc-project",
      version: 1,
      project: {
        id: project?.id ?? uid(),
        name: name.trim() || typeInfo(type).label,
        type,
        updatedAt: new Date().toISOString(),
        data,
      },
    }).catch(() => toast.error("Export impossible."));
  const rename = () => {
    setNameDraft(name);
    setNaming(true);
  };
  useDesktopCommands({
    "file:save": () => void save(),
    "file:export": exportStudy,
    "file:rename": rename,
    "help:guide": () => studyAction("guide:replay"),
  });
  const projectActions = (
    <div
      className={workbench ? "ribbon-group project-action-group" : undefined}
      role={workbench ? "group" : undefined}
      aria-label={workbench ? "Projet" : undefined}
    >
      {workbench && (
        <span className="ribbon-legend" aria-hidden="true">
          Projet
        </span>
      )}
      <div className="project-actions">
        {tools}
        <ReportButton
          {...reportOptions}
          project={{
            id: project?.id ?? "draft",
            name: name.trim() || typeInfo(type).label,
            type,
            data,
            updatedAt: project?.updatedAt ?? new Date().toISOString(),
          }}
        />
        {extra && (
          <div
            ref={extraRef}
            className={`project-extra${workbench && compact ? " project-extra-in-menu" : ""}`}
          >
            {extra}
          </div>
        )}
        {workbench ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <IconButton label="Autres actions du projet">
                <Ellipsis />
              </IconButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {compact && extra && (
                <DropdownMenuItem
                  onSelect={() =>
                    extraRef.current
                      ?.querySelector<HTMLButtonElement>("button")
                      ?.click()
                  }
                >
                  {type === "building"
                    ? "Dimensions types du projet"
                    : "Calcul simplifié G/Q"}
                </DropdownMenuItem>
              )}
              {compact && ["beam", "frame"].includes(type) && (
                <DropdownMenuItem
                  onSelect={() =>
                    document
                      .querySelector<HTMLButtonElement>(
                        '.workbench-project-header [aria-label="Dimensions types du projet"]',
                      )
                      ?.click()
                  }
                >
                  Dimensions types du projet
                </DropdownMenuItem>
              )}
              {compact && (
                <DropdownMenuItem
                  onSelect={() => desktopCommand("help:shortcuts")}
                >
                  Raccourcis clavier et souris
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onSelect={rename}>
                <Pencil />
                Renommer le projet
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={exportStudy}>
                <Download />
                Exporter le projet
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => studyAction("guide:replay")}>
                <CircleHelp />
                Rejouer le guide
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <>
            <IconButton
              label="Rejouer le guide"
              onClick={() => studyAction("guide:replay")}
            >
              <CircleHelp />
            </IconButton>
            <IconButton
              label="Exporter le projet"
              onClick={() =>
                void exportJson(`${name || type}.calisigma.json`, {
                  format: "structcalc-project",
                  version: 1,
                  project: {
                    id: project?.id ?? uid(),
                    name: name.trim() || typeInfo(type).label,
                    type,
                    updatedAt: new Date().toISOString(),
                    data,
                  },
                }).catch(() => toast.error("Export impossible."))
              }
            >
              <Download />
            </IconButton>
          </>
        )}
        <Button
          data-autosave-status={temporary ? "temporary" : automatic.status}
          title={
            automatic.status === "saved"
              ? "Enregistré automatiquement sur cet appareil"
              : automatic.status === "error"
                ? "Sauvegarde impossible : réessayez"
                : "Enregistrement automatique actif"
          }
          aria-label={
            saving
              ? "Enregistrement en cours"
              : saved
                ? "Enregistré"
                : "Enregistrer"
          }
          onClick={() => void save()}
          data-tour="save"
          disabled={saving || temporary || !created}
        >
          {saving ? (
            <LoaderCircle className="animate-spin" />
          ) : saved || (project && automatic.status === "saved") ? (
            <ProjectToolIcon name="saved" />
          ) : (
            <Save />
          )}
          {!workbench && (
            <span className="button-text">
              {saved || (project && automatic.status === "saved")
                ? "Enregistré"
                : "Enregistrer"}
            </span>
          )}
        </Button>
        {project && (
          <span className="sr-only" role="status">
            {temporary
              ? "Session temporaire, sauvegarde désactivée"
              : automatic.status === "saved"
                ? "Projet enregistré automatiquement"
                : automatic.status === "error"
                  ? "Modifications non sauvegardées"
                  : "Enregistrement automatique en cours"}
          </span>
        )}
      </div>
    </div>
  );
  return (
    <header
      className={`project-header compact-project-header${workbench ? " workbench-project-header" : ""}`}
      data-testid={workbench ? "project-workbench-header" : undefined}
    >
      <Dialog
        open={naming}
        onOpenChange={(open) => {
          if (created) setNaming(open);
        }}
      >
        <DialogContent
          showCloseButton={created}
          className="name-study-dialog"
          onEscapeKeyDown={(e) => {
            if (!created) e.preventDefault();
          }}
          onInteractOutside={(e) => {
            if (!created) e.preventDefault();
          }}
        >
          <DialogHeader>
            <DialogTitle>
              {created ? "Renommer l’étude" : "Comment s’appelle votre étude ?"}
            </DialogTitle>
            <DialogDescription>
              {created
                ? "Ce nom apparaîtra dans vos projets et vos exports."
                : `${typeInfo(type).label} · Donnez un nom à ce projet pour le retrouver facilement.`}
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!nameDraft.trim()) return;
              setName(nameDraft.trim());
              setCreated(true);
              setNaming(false);
              if (!created) studyAction("name:created");
            }}
          >
            <Label htmlFor="study-name">Nom du projet</Label>
            <Input
              id="study-name"
              autoFocus
              required
              maxLength={200}
              placeholder="Ex. Résidence Horizon — plancher R+1"
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
            />
            <p className="name-hint">
              Vous pourrez le renommer à tout moment dans le menu du projet.
            </p>
            <div className="name-actions">
              <Button
                type="button"
                variant="ghost"
                onClick={() => (created ? setNaming(false) : nav("/"))}
              >
                Annuler
              </Button>
              <Button type="submit" disabled={!nameDraft.trim()}>
                {created ? "Enregistrer le nom" : "Créer l’étude"}
                <ChevronDown className="-rotate-90" />
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
      {!hideBack && (
        <IconButton label="Retour aux calculs" onClick={() => nav("/")}>
          <ArrowLeft />
        </IconButton>
      )}
      {workbench ? (
        <h1 className="sr-only">{name}</h1>
      ) : (
        <div className="project-heading">
          <button
            className="study-name-button"
            onClick={() => {
              setNameDraft(name);
              setNaming(true);
            }}
            title={name}
            aria-label={`Renommer le projet ${name}`}
          >
            <h1>{name}</h1>
            <Pencil size={13} />
          </button>
          <span className="study-type-description">{typeInfo(type).label}</span>
        </div>
      )}
      {toolbar && (
        <div className="project-header-toolbar">
          {toolbar}
          {flowActions && projectActions}
          {trailingToolbar}
        </div>
      )}
      {!flowActions && projectActions}
    </header>
  );
}
export function Empty({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="empty-state">
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  );
}
export function FormGrid({ children }: { children: ReactNode }) {
  return <div className="form-grid">{children}</div>;
}
