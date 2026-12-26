/**
 * Loads each chapter on its own, so one broken file does not hide the others.
 * ONLY=ch03,ch04 limits which chapters are tested (the rest still load).
 */
import { CHAPTER_IDS, type Chapter, type ChapterId } from "../src/core/types";

export const chapters: Partial<Record<ChapterId, Chapter>> = {};
export const loadErrors: Partial<Record<ChapterId, unknown>> = {};

for (const id of CHAPTER_IDS) {
  try {
    chapters[id] = (await import(`../src/content/${id}`))[id];
  } catch (e) {
    loadErrors[id] = e;
  }
}

export const only = process.env.ONLY?.split(",");
export const tested = CHAPTER_IDS.filter((id) => !only || only.includes(id));

export const emptyChapter = (id: ChapterId): Chapter => ({
  id,
  title: id,
  dateline: "",
  set: "office",
  player: "detective",
  intro: [],
  hotspots: [],
  actors: [],
  scripts: {},
  evidence: {},
  puzzles: {},
  objectives: [],
});
