/**
 * Lines that the story draft (brief/STORY/index.html) fixes and more than one
 * place uses. The dedication is a single editable constant, as the brief asks.
 */
import type { AnomalyId } from "../core/types";

export const DEDIKACIO =
  "Dr. Fenyvesi Csabának — a nyomozónak, a védőnek, a mesternek. Szeretettel, karácsonyra. 2026.";

export const TITLE = "Az utolsó példány";
export const CASE_NO = "Bűnügyi akta · 2006/114";
export const SUBTITLE = "Nyomozás négy városon és nyolc éven át";

/** The four details that do not fit: slots in the case file, filled in chapters 3–6. */
export const ANOMALIES: Record<AnomalyId, string> = {
  a1: "Márta már a gyilkosság ELŐTT elutazott (pecsét: ápr. 21.)",
  a2: "Weisz PÉNTEKEN maga küldte el a kötetet Mártával (fax, 19:42)",
  a3: "Keller, az „ügynök” ott volt Weisz pécsi temetésén (fotó)",
  a4: "Keller Pécsett aludt a gyilkosság éjjelén (panzió az udvar felől)",
};
export const ANOMALY_IDS = ["a1", "a2", "a3", "a4"] as const;

/** The draft's title page (UI title screen). */
export const TITLE_LINES = ["Egy antikvárius halott.", "Egy könyv hiányzik.", "Egy nő eltűnt."];
export const CHERCHEZ_FEMME = "Cherchez la femme.";
export const CHERCHEZ_VERITE = "Cherchez la vérité.";
/** The draft's last card (UI end screen). */
export const ROOM_LINE = "A szoba sosem hazudik.";
export const CHRISTMAS_LINE = "Boldog karácsonyt!";
