import { useCanvasGeometry } from "./playground";
import { retainingSvg } from "@/domain/retaining/drawing";
import type { RetainingModel } from "@/domain/retaining/model";
import type { RCResult } from "@/lib/rc-engine";
export function RetainingDrawing({
  model,
  result,
}: {
  model: RetainingModel;
  result?: RCResult;
}) {
  const { height, units } = useCanvasGeometry();
  const scale = units > 1.8 ? 1.22 : Math.min(1, (height - 80) / 670);
  return (
    <g
      transform={`translate(${500 - 500 * scale},${Math.max(25, (height - 670 * scale) / 2)}) scale(${scale})`}
      dangerouslySetInnerHTML={{
        __html: retainingSvg(
          model,
          result,
          true,
          Math.max(1, (0.86 * units) / scale),
          units > 1.8,
        )
          .replace(/^<svg[^>]*>/, "")
          .replace(/<\/svg>$/, ""),
      }}
    />
  );
}
