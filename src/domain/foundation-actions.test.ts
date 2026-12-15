import { expect, it } from "vitest";
import { design, foundationDefaults, foundationSchema } from "./foundation";
import { predimDefaults } from "./predim";
import {
  defaultFoundationActions,
  resolveFoundationActions,
} from "./foundation-actions";
import { editFoundation } from "../pages/foundation-parameters";
const soil = {
  net: 800,
  settlementReference: "G2 favorable",
  stabilityReference: "G2 favorable",
  differentialReference: "G2 favorable",
};
it("nouvelles semelles en G/Q, anciennes études inchangées", () => {
  expect(predimDefaults("footing").foundation?.actions).toBeDefined();
  const legacy = {
    ...foundationDefaults(),
    ...soil,
    ultimate: 701,
    service: 501,
    sustained: 401,
  };
  expect(foundationSchema.parse(legacy).actions).toBeUndefined();
  expect(design(legacy, false, "C25/30").geo.rows.map((r) => r.N)).toEqual([
    701, 501, 401,
  ]);
});
it("G/Q : combinaisons et poids propres ajoutés une seule fois, unités filantes conservées", () => {
  const f = {
    ...foundationDefaults(),
    ...soil,
    actions: {
      ...defaultFoundationActions(),
      permanent: 500,
      variable: 200,
      psi2: 0.3,
    },
  };
  const normalized = resolveFoundationActions(f);
  expect([
    normalized.ultimate,
    normalized.service,
    normalized.sustained,
  ]).toEqual([975, 700, 560]);
  const r = design(f, false, "C25/30");
  expect(r.geo.allRows).toHaveLength(12);
  expect(r.geo.rows.map((row) => row.V)).toEqual([1029, 740, 600]);
  expect(r.rc).toBeDefined();
  const strip = design(f, true, "C25/30");
  expect(strip.geo.A).toBe(2);
  expect(strip.geo.rows[0].V).toBe(1002);
});
it("absence de Q : détecte une excentricité défavorable masquée par un moment opposé", () => {
  const f = {
    ...foundationDefaults(),
    ...soil,
    actions: {
      ...defaultFoundationActions(),
      permanent: 200,
      variable: 200,
      psi2: 0.8,
      momentG: 300,
      momentQ: -270,
    },
  };
  const conventional = resolveFoundationActions(f);
  // The three fully loaded states stay inside B/3. Q absent reveals the eccentric permanent action.
  expect(
    design(
      { ...conventional, actions: undefined },
      false,
      "C25/30",
    ).geo.rows.every((row) => row.e < 2 / 3),
  ).toBe(true);
  const auto = design(f, false, "C25/30");
  expect(
    auto.geo.allRows.some(
      (row) => row.label.includes("+ 0 Q") && row.e > 2 / 3,
    ),
  ).toBe(true);
  expect(auto.geotechnicalOK).toBe(false);
  expect(auto.rc).toBeUndefined();
});
it("modification des actions : annule les confirmations externes", () => {
  const f = {
    ...foundationDefaults(),
    ...soil,
    soilReference: "Rapport G2",
    actions: defaultFoundationActions(),
  };
  expect(
    editFoundation(f, { actions: { ...f.actions } }).stabilityReference,
  ).toBe(f.stabilityReference);
  const edited = editFoundation(f, {
    actions: { ...f.actions, variable: 200 },
  });
  expect([
    edited.soilReference,
    edited.settlementReference,
    edited.stabilityReference,
    edited.differentialReference,
  ]).toEqual(["", "", "", ""]);
});
