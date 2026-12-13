import { retainingDefaults } from "./retaining/model";
import { rcWallDefaults, rcTieDefaults } from "./rc/wall-model";
import { rcColumnDefaults, rcBeamDefaults } from "./rc/model";
import { groundSlabDefaults } from "./ground-slab";
import { beamPreset, framePreset } from "./analysis";
import { buildingDefaults } from "./building";
import { descentDefaults } from "./descent";
import { predimDefaults } from "./predim";
import type { Workspace } from "@/lib/storage";
import type { ProjectType } from "./projects";

export function projectDefaults(
  type: ProjectType,
  preferences: Workspace["preferences"],
) {
  if (type === "ground-slab") return groundSlabDefaults();
  const fck = Number(preferences.concrete.match(/\d+/)?.[0] ?? 25);
  if (type === "retaining") return retainingDefaults(fck);
  if (type === "wall") return rcWallDefaults(fck);
  if (type === "tie") return rcTieDefaults(fck);
  if (type === "column") return rcColumnDefaults(fck);
  if (type === "beam-size") return rcBeamDefaults(fck);
  if (type === "beam") return beamPreset();
  if (type === "frame") return framePreset();
  if (type === "building") return buildingDefaults();
  if (type === "column-load" || type === "wall-load")
    return { ...descentDefaults(type), ...preferences };
  return predimDefaults(type, preferences.code, preferences.concrete);
}
