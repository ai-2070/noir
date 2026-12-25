/** The camera during a conversation. */
import { describe, expect, test } from "bun:test";
import { ACROSS, DOWN, stage, TALL, type Free, type Subject } from "../src/engine/staging";

// 1080p: 480 × 270 art pixels, the text box along the bottom, the case card top left
const free: Free = { left: -240, right: 240, top: -135, bottom: 92, card: { right: -135, bottom: -38 } };
const man = (x: number, z: number): Subject => ({ x, z, tall: TALL });

const clear = (at: { x: number; z: number }, s: Subject) => {
  const right = (s.x - at.x) * ACROSS;
  const feet = (s.z - at.z) * DOWN;
  expect(feet).toBeLessThanOrEqual(free.bottom);
  expect(feet - s.tall).toBeGreaterThanOrEqual(free.top);
  expect(Math.abs(right)).toBeLessThanOrEqual(240);
  expect(right < free.card.right && feet - s.tall < free.card.bottom).toBe(false);
};

describe("the camera during a conversation", () => {
  test("stays put when everybody can be seen", () => {
    const rest = { x: 1, z: -4 };
    expect(stage(rest, [man(0, 0), man(3, -2)], free)).toEqual(rest);
  });

  test("looks further forward for someone behind the text box", () => {
    const at = stage({ x: 0, z: -5 }, [man(0, 3)], free);
    expect(at.x).toBe(0);
    expect(at.z).toBeGreaterThan(-5);
    clear(at, man(0, 3));
  });

  test("brings a speaker out from behind the case card", () => {
    const him = man(-11, -8);
    clear(stage({ x: 0, z: -4 }, [him], free), him);
  });

  test("keeps the one who matters most when it cannot have both", () => {
    const far = man(40, 0);
    const him = man(-2, 0);
    clear(stage({ x: 0, z: -4 }, [far, him], free), him);
  });
});
