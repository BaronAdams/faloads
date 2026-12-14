import { useCanvasGeometry } from "./playground";
import { retainingMechanicalSvg } from "@/domain/retaining/mechanical";
import { retainingSvg } from "@/domain/retaining/drawing";
import type { RetainingModel } from "@/domain/retaining/model";
import type { RCResult } from "@/lib/rc-engine";
export function RetainingDrawing({
  model,
  result,
  mechanical = false,
  loadCase,
}: {
  model: RetainingModel;
  result?: RCResult;
  mechanical?: boolean;
  loadCase?: string;
}) {
  const { height, units } = useCanvasGeometry();
  const scale = units > 1.8 ? 1.22 : Math.min(1, (height - 80) / 670);
  const sceneHeight = mechanical && result ? 750 : 670;
  const content =
    mechanical && result
      ? retainingMechanicalSvg(
          model,
          result,
          loadCase,
          true,
          Math.max(1, (0.86 * units) / scale),
          units > 1.8,
        )
      : retainingSvg(
          model,
          result,
          true,
          Math.max(1, (0.86 * units) / scale),
          units > 1.8,
        );
  return (
    <g
      transform={`translate(${500 - 500 * scale},${Math.max(25, (height - sceneHeight * scale) / 2)}) scale(${scale})`}
      dangerouslySetInnerHTML={{
        __html: content.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, ""),
      }}
    />
  );
}
