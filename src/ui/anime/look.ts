/** The look, as the interface needs it: asking for it, and changing it behind the curtain. */
import { chooseLook, useLook, type Look } from "../../engine/look";
import { cutTo } from "../transition";

export const useAnime = () => useLook((s) => s.look === "anime");

/** Every room is built again for the other look, so nobody is to see it happen. */
export function switchLook(look: Look) {
  if (look !== useLook.getState().look) cutTo(() => chooseLook(look));
}
