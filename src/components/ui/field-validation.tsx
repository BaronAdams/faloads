import { useId, useLayoutEffect, useRef, useState, type Ref } from "react";
import { createPortal } from "react-dom";

/** Validation stays anchored to its field, outside scrolling/clipping ancestors. */
export function useFieldValidation<
  T extends HTMLInputElement | HTMLTextAreaElement,
>(
  ref?: Ref<T>,
  value?: unknown,
  disabled?: boolean,
  readOnly?: boolean,
  externalError?: string,
) {
  const element = useRef<T>(null),
    tooltipElement = useRef<HTMLDivElement>(null),
    clearance = useRef<{ owner: HTMLElement; padding: string }>(null),
    id = useId(),
    externalWasSet = useRef(false);
  const [message, setMessage] = useState(""),
    [active, setActive] = useState(false),
    [hover, setHover] = useState(false),
    [box, setBox] = useState<DOMRect>();
  const sync = () => {
    const e = element.current;
    if (e) {
      if (externalError) {
        e.setCustomValidity(externalError);
        externalWasSet.current = true;
      } else if (externalWasSet.current) {
        e.setCustomValidity("");
        externalWasSet.current = false;
      }
      const v = e.validity;
      const native = v.valueMissing
        ? "Ce champ est obligatoire."
        : v.typeMismatch
          ? "Respectez le format demandé."
          : v.rangeUnderflow
            ? `Valeur minimale : ${e.getAttribute("min")}.`
            : v.rangeOverflow
              ? `Valeur maximale : ${e.getAttribute("max")}.`
              : v.patternMismatch
                ? "Respectez le format demandé."
                : v.stepMismatch
                  ? "Respectez le pas de saisie demandé."
                  : e.validationMessage;
      const currentMessage =
        e.disabled || e.readOnly
          ? ""
          : v.customError
            ? e.validationMessage
            : native;
      setMessage(currentMessage);
      if (!currentMessage || (!active && !hover)) return;
      const r = e.getBoundingClientRect();
      setBox((p) =>
        p &&
        p.top === r.top &&
        p.left === r.left &&
        p.width === r.width &&
        p.height === r.height
          ? p
          : r,
      );
    }
  };
  useLayoutEffect(() => {
    sync();
  }, [value, disabled, readOnly, active, hover, externalError]);
  useLayoutEffect(() => {
    if (!message || (!active && !hover)) return;
    const move = () => setBox(element.current?.getBoundingClientRect());
    window.addEventListener("scroll", move, true);
    window.addEventListener("resize", move);
    return () => {
      window.removeEventListener("scroll", move, true);
      window.removeEventListener("resize", move);
    };
  }, [message, active, hover]);
  useLayoutEffect(() => {
    const field = element.current,
      tip = tooltipElement.current;
    if (!field || !tip || (!active && !hover)) return;
    let owner = field.parentElement;
    while (
      owner &&
      (!/auto|scroll/.test(getComputedStyle(owner).overflowY) ||
        owner.scrollHeight <= owner.clientHeight)
    )
      owner = owner.parentElement;
    if (!owner) return;
    const bottom = Math.min(
        owner.getBoundingClientRect().bottom,
        window.innerHeight - 8,
      ),
      delta = tip.getBoundingClientRect().bottom + 8 - bottom;
    if (delta <= 1) return;
    const available = owner.scrollHeight - owner.clientHeight - owner.scrollTop;
    if (available < delta) {
      clearance.current ??= { owner, padding: owner.style.paddingBottom };
      owner.style.paddingBottom = `${parseFloat(getComputedStyle(owner).paddingBottom) + delta - available}px`;
    }
    owner.scrollBy({ top: delta, behavior: "instant" });
  }, [message, active, hover, box]);
  useLayoutEffect(
    () => () => {
      if (clearance.current) {
        clearance.current.owner.style.paddingBottom = clearance.current.padding;
        clearance.current = null;
      }
    },
    [message, active, hover],
  );
  const attach = (node: T | null) => {
    element.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  };
  const tooltip =
    message &&
    (active || hover) &&
    box &&
    box.bottom > 0 &&
    box.top < window.innerHeight
      ? createPortal(
          <div
            ref={tooltipElement}
            id={id}
            role="tooltip"
            aria-live="polite"
            className="field-validation-tooltip"
            style={{
              top: box.bottom + 6,
              left: Math.max(8, Math.min(box.left, window.innerWidth - 288)),
              maxWidth: Math.min(280, window.innerWidth - 16),
            }}
          >
            {message}
          </div>,
          document.body,
        )
      : null;
  return {
    ref: attach,
    id,
    message,
    tooltip,
    sync,
    onFocus: () => {
      setActive(true);
      sync();
    },
    onBlur: () => {
      setActive(false);
      sync();
    },
    onMouseEnter: () => {
      setHover(true);
      sync();
    },
    onMouseLeave: () => setHover(false),
  };
}
