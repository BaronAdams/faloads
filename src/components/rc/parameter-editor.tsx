import type { ComponentProps } from "react";
import { DetailDialog } from "@/components/desktop-tools";
import { EditorSheet } from "@/components/editor-sheet";
import { runtime, useCompactViewport } from "@/lib/runtime";

type Props = Pick<
  ComponentProps<typeof DetailDialog>,
  "open" | "onOpenChange" | "title" | "children" | "description"
>;

export function RCParameterEditor({ description, ...props }: Props) {
  const compact = useCompactViewport();
  if (runtime === "mobile" || (runtime === "web" && compact)) {
    return (
      <EditorSheet
        {...props}
        className="rc-parameter-sheet"
        description={
          description ??
          "Adaptez les données, puis appliquez pour relancer le dimensionnement."
        }
      />
    );
  }
  return (
    <DetailDialog
      {...props}
      description={
        description ??
        "Les paramètres sont appliqués ensemble. Annuler conserve les données précédentes."
      }
    />
  );
}
