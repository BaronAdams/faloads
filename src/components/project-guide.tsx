import { runtime } from "@/lib/runtime";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { ArrowUpRight, X } from "lucide-react";
import { Button } from "./ui/button";
import { useWorkspace } from "@/lib/workspace";
import { type ProjectType } from "@/domain/projects";
import { studyAction } from "@/lib/study-events";
const GuideContext = createContext<{ active: boolean; instruction?: string }>({
  active: false,
});
export const useStudyGuide = () => useContext(GuideContext);
type Step = { target: string; title: string; text: string; action: string };
const stepsFor = (type: ProjectType, rc = false): Step[] => {
  const save: Step = {
    target: "save",
    title: "Votre étude est conservée",
    text: "La sauvegarde est automatique sur cet appareil. Le bouton Enregistrer permet aussi de la forcer à tout moment.",
    action: "project:saved",
  };
  if ((type === "footing" || type === "retaining") && rc)
    return [
      {
        target: "parameters",
        title:
          type === "retaining"
            ? "Définissez le mur et son terrain"
            : "Définissez la semelle",
        text: "Ouvrez les paramètres. Le plan et la coupe restent votre espace de travail.",
        action: "parameters:open",
      },
      {
        target: "parameters-done",
        title: "Appliquez les paramètres",
        text: "Renseignez la géométrie, les efforts et le terrain de l’étude. Appliquez pour revenir au schéma.",
        action: "parameters:close",
      },
      {
        target: "calculate",
        title: "Lancez le calcul",
        text: "Le calcul vérifie d’abord la géotechnique, puis dimensionne les armatures si les données le permettent.",
        action: "calculation:complete",
      },
      {
        target: "results-done",
        title: "Consultez les résultats",
        text: "Parcourez les contrôles géotechniques et les résultats BA. Fermez le panneau pour retrouver le dessin.",
        action: "results:close",
      },
      save,
    ];
  if (type === "footing")
    return [
      {
        target: "predim-inputs",
        title: "Dimensionnez la semelle",
        text: "Saisissez les efforts combinés et les données du sol, puis choisissez Calculer la semelle pour vérifier la portance avant le ferraillage.",
        action: "input:edited",
      },
      save,
    ];
  if (type === "beam" || type === "frame")
    return [
      {
        target: "parameters",
        title: "Commencez par le modèle",
        text: "Ouvrez les paramètres. Le schéma restera votre espace de travail principal.",
        action: "parameters:open",
      },
      {
        target: "parameters-inputs",
        title: "Adaptez la géométrie",
        text: "Modifiez une valeur pour adapter le modèle à votre étude.",
        action: "input:edited",
      },
      {
        target: "parameters-done",
        title: "Revenez au schéma",
        text: "Fermez les paramètres pour construire votre modèle sur le dessin.",
        action: "parameters:close",
      },
      {
        target: "add",
        title: "Ajoutez un élément",
        text:
          runtime === "desktop"
            ? "Ouvrez Ajouter, choisissez un élément puis modifiez ses valeurs dans la barre de paramètres."
            : "Ouvrez Ajouter, choisissez un élément, renseignez ses valeurs puis appliquez.",
        action: "element:applied",
      },
      {
        target: "calculate",
        title: "Lancez l’analyse",
        text: "Calculez le modèle. Les efforts et déplacements seront disponibles après cette étape.",
        action: "calculation:complete",
      },
      {
        target: "results",
        title: "Consultez les valeurs",
        text: "Ouvrez les résultats chiffrés. Les diagrammes se choisissent directement sur le schéma.",
        action: "results:open",
      },
      {
        target: "results-done",
        title: "Retrouvez votre espace",
        text: "Fermez le panneau. Vous pourrez le rouvrir à tout moment.",
        action: "results:close",
      },
      save,
    ];
  if (rc && ["column", "beam-size", "wall", "tie"].includes(type))
    return [
      {
        target: "parameters",
        title: "Définissez votre élément BA",
        text: "Ouvrez les paramètres pour adapter la section et les actions à votre étude.",
        action: "parameters:open",
      },
      {
        target: "parameters-inputs",
        title: "Adaptez les données",
        text: "Les onglets regroupent géométrie, matériaux, actions, armatures et méthode. Modifiez une donnée.",
        action: "input:edited",
      },
      {
        target: "parameters-done",
        title: "Appliquez vos paramètres",
        text: "Appliquez les paramètres. Pour une poutre, précisez aussi sa liaison aux appuis dans Méthode.",
        action: "parameters:close",
      },
      {
        target: "calculate",
        title: "Lancez le dimensionnement",
        text: "Le moteur vérifie l’élément et détermine ses armatures. Les résultats demandent un nouveau calcul après chaque modification.",
        action: "calculation:complete",
      },
      {
        target: "results",
        title: "Consultez les contrôles",
        text: "Le panneau présente les armatures, la démarche, les contrôles et le domaine couvert.",
        action: "results:open",
      },
      {
        target: "results-done",
        title: "Explorez le ferraillage",
        text: "Revenez au schéma pour voir les armatures calculées et, pour la poutre, les enveloppes M et V.",
        action: "results:close",
      },
      save,
    ];
  if (type === "column-load" || type === "wall-load")
    return [
      {
        target: "next",
        title: "Définissez le système porteur",
        text: "Choisissez le règlement et le cheminement des charges, puis passez aux portées.",
        action: "descent:1",
      },
      {
        target: "next",
        title: "Délimitez la surface d’influence",
        text: "Renseignez les longueurs indiquées sur le schéma, puis continuez.",
        action: "descent:2",
      },
      {
        target: "level-edit",
        title: "Renseignez les charges par niveau",
        text: "Ouvrez un niveau, adaptez ses charges, puis appliquez les changements.",
        action: "level:applied",
      },
      {
        target: "next",
        title: "Vérifiez le récapitulatif",
        text: "Passez à la vérification du modèle avant de lancer le calcul.",
        action: "descent:3",
      },
      {
        target: "next",
        title: "Calculez la descente de charges",
        text: "Lancez le calcul. La fiche de résultats s’ouvrira une fois les efforts déterminés.",
        action: "calculation:complete",
      },
      save,
    ];
  if (type === "building")
    return [
      ...(runtime === "desktop"
        ? [
            {
              target: "building-grid",
              title: "Définissez le niveau actif",
              text: "Ouvrez sa grille pour retrouver toutes les travées de ce niveau.",
              action: "grid:open",
            },
          ]
        : []),
      ...(runtime !== "desktop"
        ? [
            {
              target: "parameters",
              title: "Définissez le bâtiment",
              text: "Ouvrez les paramètres pour adapter la grille et les portées.",
              action: "parameters:open",
            },
          ]
        : []),
      {
        target: "building-inputs",
        title: "Adaptez votre trame",
        text: "Modifiez une portée de la grille du niveau actif.",
        action: "input:edited",
      },
      ...(runtime === "desktop"
        ? [
            {
              target: "grid-done",
              title: "Revenez à la structure",
              text: "Fermez la grille. Sélectionnez ensuite les éléments pour accéder à leurs propriétés dans la barre supérieure.",
              action: "grid:close",
            },
          ]
        : []),
      ...(runtime !== "desktop"
        ? [
            {
              target: "parameters-done",
              title: "Revenez au plan",
              text: "Fermez les paramètres pour travailler sur le schéma.",
              action: "parameters:close",
            },
          ]
        : []),
      {
        target: "calculate",
        title: "Calculez le bâtiment",
        text: "Le calcul descend du dernier niveau vers le RDC et ouvre le tableau des cumulés.",
        action: "calculation:complete",
      },
      save,
    ];

  return [
    {
      target: "predim-inputs",
      title: "Renseignez votre élément",
      text: "Renseignez les données de votre élément en béton armé. Les dimensions proposées se mettent à jour à côté du formulaire.",
      action: "input:edited",
    },
    save,
  ];
};
export function ProjectGuide({
  type,
  existing,
  children,
  rc = false,
}: {
  type: ProjectType;
  existing: boolean;
  rc?: boolean;
  children: ReactNode;
}) {
  const { workspace, update, temporary } = useWorkspace();
  const guideKey = rc ? `${type}:ec2-v1` : type;
  const progress = workspace.guides[guideKey];
  const [started, setStarted] = useState(existing),
    [step, setStep] = useState(0),
    [done, setDone] = useState(progress?.completed ?? false);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const steps = stepsFor(type, rc),
    active = started && !done && step < steps.length;
  const current = steps[step],
    latest = useRef(workspace.guides);
  latest.current = workspace.guides;
  const persist = (next: number, completed: boolean) => {
    setStep(next);
    setDone(completed);
    if (!temporary)
      void update({
        guides: { ...latest.current, [guideKey]: { step: next, completed } },
      }).catch(() => {});
  };
  useEffect(() => {
    if (!active || current?.action !== "project:saved" || temporary) return;
    const timer = setInterval(() => {
      if (document.querySelector('[data-autosave-status="saved"]'))
        studyAction("project:saved");
    }, 1400);
    return () => clearInterval(timer);
  }, [active, current?.action, temporary]);
  useEffect(() => {
    const listener = (event: Event) => {
      const action = (event as CustomEvent<string>).detail;
      if (action === "name:created") setStarted(true);
      if (action === "guide:replay") {
        setStarted(true);
        persist(0, false);
      }
      if (action === "guide:skip") persist(steps.length, true);
      if (active && current?.action === action)
        persist(step + 1, step + 1 >= steps.length);
    };
    window.addEventListener("study-action", listener);
    return () => window.removeEventListener("study-action", listener);
  });
  useEffect(() => {
    if (!active) {
      setRect(null);
      return;
    }
    let first = true;
    const locate = () => {
      const selector = `[data-tour="${current.target}"]`;
      // A toolbar and its detail dialog may expose the same step target.
      // Keep the guide in the active dialog rather than behind its backdrop.
      let el =
        document.querySelector<HTMLElement>(`[role="dialog"] ${selector}`) ??
        document.querySelector<HTMLElement>(selector);
      if (
        ["parameters-inputs", "predim-inputs", "building-inputs"].includes(
          current.target,
        )
      )
        el = el?.querySelector<HTMLElement>(".field") ?? el;
      if (["add", "level-edit"].includes(current.target))
        el =
          document.querySelector<HTMLElement>('[data-tour="element-apply"]') ??
          (current.target === "add"
            ? document.querySelector<HTMLElement>('[role="menu"]')
            : null) ??
          el;
      let r = el?.getBoundingClientRect();
      const ribbon = el
        ?.closest(".project-header-toolbar")
        ?.getBoundingClientRect();
      if (
        first &&
        el &&
        r &&
        (r.top < 0 ||
          r.bottom > innerHeight ||
          r.left < (ribbon?.left ?? 0) ||
          r.right > (ribbon?.right ?? innerWidth))
      ) {
        el.scrollIntoView({
          block: ribbon ? "nearest" : "center",
          inline: "center",
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
            .matches
            ? "instant"
            : "smooth",
        });
        r = el.getBoundingClientRect();
      }
      first = false;
      setRect((prev) =>
        !r || r.width === 0 || r.height === 0
          ? null
          : prev &&
              Math.abs(prev.x - r.x) < 1 &&
              Math.abs(prev.y - r.y) < 1 &&
              prev.width === r.width &&
              prev.height === r.height
            ? prev
            : r,
      );
    };
    locate();
    const timer = window.setInterval(locate, 150);
    return () => clearInterval(timer);
  }, [active, current?.target]);
  const width = Math.min(310, window.innerWidth - 24);
  const x = rect
    ? Math.max(12, Math.min(window.innerWidth - width - 12, rect.x))
    : 12;
  const top = rect
    ? rect.bottom + 12 + 185 < window.innerHeight
      ? rect.bottom + 12
      : Math.max(12, rect.top - 190)
    : 12;
  return (
    <GuideContext
      value={{ active, instruction: active ? current?.text : undefined }}
    >
      {children}
      {active &&
        rect &&
        createPortal(
          <div
            className="study-guide"
            aria-label="Guide de première utilisation"
          >
            <div
              className="guide-spotlight"
              aria-hidden="true"
              style={{
                left: rect.x - 5,
                top: rect.y - 5,
                width: rect.width + 10,
                height: rect.height + 10,
              }}
            />
            <aside
              className="guide-coach"
              key={step}
              style={{ left: x, top, width }}
              aria-live="polite"
            >
              <div className="guide-coach-top">
                <span>
                  <ArrowUpRight size={15} /> PREMIERS PAS · {step + 1}/
                  {steps.length}
                </span>
                <button
                  aria-label="Passer le guide"
                  onClick={() => studyAction("guide:skip")}
                >
                  <X size={16} />
                </button>
              </div>
              <strong>{current.title}</strong>
              <p>{current.text}</p>
              <div className="guide-progress">
                {steps.map((_, i) => (
                  <i key={i} className={i <= step ? "active" : ""} />
                ))}
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => studyAction("guide:skip")}
              >
                Explorer librement
              </Button>
            </aside>
          </div>,
          document.body,
        )}
    </GuideContext>
  );
}
