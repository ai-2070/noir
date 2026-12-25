import type { PlayCamera } from "../core/types";

/** One metre in world units: an adult of 1.75 m stands 3.1 units tall. */
export const METRE = 1.77;

/**
 * The play camera of every place out of doors. It stands back and low, so that
 * houses rise, streets run off and the skyline is there while one walks.
 */
export const OUTDOORS: PlayCamera = { wide: 4 / 3, pitch: 26, fov: 38, ahead: 11 };
