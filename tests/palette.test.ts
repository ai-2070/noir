import { expect, test } from "bun:test";
import { C, PALETTE } from "../src/engine/palette";

test("every named ink is in the palette the composite snaps to", () => {
  for (const [name, hex] of Object.entries(C)) expect(PALETTE as readonly string[], name).toContain(hex);
});
