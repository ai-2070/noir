import { write } from "./anime/letters";
import { lettering } from "./samples";

/**
 * A 3×5 bitmap font for in-world signage (nameplates, calendar, labels).
 * Canvas fillText anti-aliases, which turns to mush at 16 texels per unit;
 * these glyphs land on exact texels.
 */
const GLYPHS: Record<string, string> = {
  A: "010101111101101",
  B: "110101110101110",
  C: "011100100100011",
  D: "110101101101110",
  E: "111100110100111",
  F: "111100110100100",
  G: "011100101101011",
  H: "101101111101101",
  I: "111010010010111",
  J: "001001001101010",
  K: "101101110101101",
  L: "100100100100111",
  M: "101111111101101",
  N: "110101101101101",
  O: "010101101101010",
  P: "110101110100100",
  Q: "010101101110011",
  R: "110101110101101",
  S: "011100010001110",
  T: "111010010010010",
  U: "101101101101111",
  V: "101101101101010",
  W: "101101111111101",
  X: "101101010101101",
  Y: "101101010010010",
  Z: "111001010100111",
  "0": "111101101101111",
  "1": "010110010010111",
  "2": "110001010100111",
  "3": "110001010001110",
  "4": "101101111001001",
  "5": "111100110001110",
  "6": "011100111101111",
  "7": "111001010010010",
  "8": "111101111101111",
  "9": "111101111001110",
  ".": "000000000000010",
  ",": "000000000010100",
  "-": "000000111000000",
  "'": "010010000000000",
  "!": "010010010000010",
  "&": "010101010101011",
  ":": "000010000010000",
  "/": "001001010100100",
  "#": "101111101111101",
  "?": "110001010000010",
  "¥": "101101010111010",
  '"': "101101000000000",
  "(": "010100100100010",
  ")": "010001001001010",
  "+": "000010111010000",
  " ": "000000000000000",
};

// Hungarian accents sit one or two texels ABOVE the glyph box: [dx, dy] pairs.
const MARKS: Record<string, [number, number][]> = {
  "\u0301": [
    [2, -2],
    [1, -1],
  ], // acute
  "\u0308": [
    [0, -2],
    [2, -2],
  ], // umlaut
  "\u030b": [
    [1, -1],
    [2, -2],
    [3, -1],
    [4, -2],
  ], // double acute
};

export function textWidth(text: string, spacing = 1) {
  return [...text.normalize("NFC")].length * (3 + spacing) - spacing;
}

/**
 * Draws text with its top-left corner at (x, y) in texel coordinates. Accented
 * capitals need two free texel rows above y.
 */
export function drawPixelText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  spacing = 1,
) {
  lettering(ctx);
  if (write(ctx, text.toUpperCase(), { x, y, w: textWidth(text, spacing), h: 5 }, color)) return;
  ctx.fillStyle = color;
  let cx = Math.round(x);
  const cy = Math.round(y);
  for (const ch of text.normalize("NFC").toUpperCase()) {
    const [base, mark] = ch.normalize("NFD");
    const g = GLYPHS[base] ?? GLYPHS[" "];
    for (let i = 0; i < 15; i++) {
      if (g[i] === "1") ctx.fillRect(cx + (i % 3), cy + Math.floor(i / 3), 1, 1);
    }
    for (const [dx, dy] of (mark && MARKS[mark]) || []) ctx.fillRect(cx + dx, cy + dy, 1, 1);
    cx += 3 + spacing;
  }
}
