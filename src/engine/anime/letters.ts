/**
 * Lettering in the anime look. The bitmap fonts of the pixel art turn to runes when they
 * are redrawn large, so a sign keeps its painted board and gets real type on a second,
 * finer sheet laid over it. The routines that draw letters ask `write` first; the
 * surface shader (surface.ts) lays the sheet over the board.
 */
import * as THREE from "three";
import { isAnime } from "../look";

/** What signs are set in; loaded before the first set is built (`fontsReady`). */
const FACE = '"League Gothic", "Arial Narrow", Arial, sans-serif';
/** Sheet pixels to a texel, and the longest side a sheet may have. */
const FINE = 8;
const MOST = 2048;

interface Sheet {
  ctx: CanvasRenderingContext2D;
  scale: number;
  texture: THREE.CanvasTexture;
}
const sheets = new WeakMap<object, Sheet>();
const boards = new WeakSet<object>();

/** Only what ends up as a texture can wear a sheet; a picture in a puzzle keeps its dots. */
export const isBoard = (canvas: HTMLCanvasElement) => void boards.add(canvas);

/** The sheet over a texture's picture, if anything is written on it. */
export const sheetOver = (image: unknown) =>
  image && typeof image === "object" ? (sheets.get(image)?.texture ?? null) : null;

function sheetFor(under: CanvasRenderingContext2D): Sheet | null {
  const board = under.canvas;
  let s = sheets.get(board);
  if (s) return s;
  const scale = Math.min(FINE, MOST / Math.max(board.width, board.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(board.width * scale);
  canvas.height = Math.round(board.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.premultiplyAlpha = true;
  texture.anisotropy = 8;
  s = { ctx, scale, texture };
  sheets.set(board, s);
  // what is painted over letters hides them: a board that is wiped and written again
  const fill = under.fillRect.bind(under);
  under.fillRect = (x, y, w, h) => {
    fill(x, y, w, h);
    if (w * h < 12) return;
    place(under, s!);
    ctx.clearRect(x, y, w, h);
    texture.needsUpdate = true;
  };
  return s;
}

/** The board's own coordinates, on the finer sheet. */
function place(under: CanvasRenderingContext2D, s: Sheet) {
  const m = under.getTransform();
  s.ctx.setTransform(m.a * s.scale, m.b * s.scale, m.c * s.scale, m.d * s.scale, m.e * s.scale, m.f * s.scale);
}

export interface Hand {
  /** Of the Arabic; the other face has one weight only. */
  weight?: number;
  /** Arabic runs the other way, and is fitted by its ink and not by its capitals. */
  arabic?: boolean;
}

/**
 * Sets `text` in the box whose capitals the bitmap font would have filled. False in the
 * pixel art, and where no canvas can be had: the caller then draws its own dots.
 */
export function write(
  under: CanvasRenderingContext2D,
  text: string,
  box: { x: number; y: number; w: number; h: number },
  color: string,
  hand: Hand = {},
): boolean {
  if (!isAnime() || !boards.has(under.canvas) || typeof under.getTransform !== "function") return false;
  const s = sheetFor(under);
  if (!s) return false;
  const { ctx } = s;
  place(under, s);
  ctx.save();
  ctx.fillStyle = color;
  ctx.direction = hand.arabic ? "rtl" : "ltr";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  const face = (px: number) =>
    hand.arabic
      ? `${hand.weight ?? 700} ${px}px "Segoe UI", Tahoma, "Noto Naskh Arabic", "Geeza Pro", Arial, sans-serif`
      : `400 ${px}px ${FACE}`;
  // measured large, where hinting does not matter
  ctx.font = face(100);
  const ink = ctx.measureText(text);
  const caps = hand.arabic ? ink : ctx.measureText("H");
  const tall = caps.actualBoundingBoxAscent + (hand.arabic ? caps.actualBoundingBoxDescent : 0);
  const wide = ink.actualBoundingBoxLeft + ink.actualBoundingBoxRight;
  let px = (100 * box.h) / tall;
  // letters may be drawn out or drawn in a little to fill their place, no more than a sign painter would
  let stretch = box.w / ((wide * px) / 100);
  if (stretch < 0.78) {
    px *= stretch / 0.78;
    stretch = 0.78;
  }
  stretch = Math.min(stretch, 1.45);
  const up = (tall * px) / 100;
  const base = box.y + (box.h + up) / 2 - (hand.arabic ? (caps.actualBoundingBoxDescent * px) / 100 : 0);
  ctx.translate(box.x + box.w / 2, base);
  ctx.scale(stretch, 1);
  ctx.scale(px / 100, px / 100);
  ctx.fillText(text, (ink.actualBoundingBoxLeft - ink.actualBoundingBoxRight) / 2, 0);
  ctx.restore();
  s.texture.needsUpdate = true;
  return true;
}

/** Type must be there before signs are written: a canvas does not wait for it. */
export async function fontsReady() {
  try {
    await document.fonts.load(`400 40px ${FACE}`, "AÁŐŰőűİş");
  } catch {
    /* the fallback faces will do */
  }
}
