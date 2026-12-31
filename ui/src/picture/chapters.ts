/** The pictures made by hand: one for each topic's question, then one for each side of the cover. */
import type { CraftName } from "../stage/crafts.ts";
import type { HolderName } from "./holders.ts";
import type { ThingName } from "./things.ts";

export interface Chapter { holder?: HolderName; things: readonly ThingName[]; craft: CraftName; count?: number; lit?: number; size?: number; tilt?: number }

const c = (craft: CraftName, holder: HolderName | undefined, ...things: ThingName[]): Chapter => ({ craft, ...(holder && { holder }), things });

export const CHAPTERS: readonly Chapter[] = [
  { ...c("rays", "target", "heart"), size: 0.86 },
  c("halftone", "robot", "thumb"),
  c("slice", "trap", "carrot"),
  c("engrave", "glass", "maze"),
  c("ridges", "scroll", "heart"),
  c("waves", "bubble", "lips"),
  c("xray", "head", "net"),
  c("stereo", "cloud", "links"),
  c("dazzle", "horse", "aiSly"),
  c("repeat", "apple", "bug"),
  c("rings", "palm", "power"),
  { ...c("strobe", undefined, "arm"), size: 1.06 },
  { ...c("counter", undefined, "ai", "aiWink"), size: 0.98 },
  c("shards", "cage", "key"),
  c("blocks", "vault", "virus"),
  c("scales", "flask", "aiShock"),
  c("facets", "book", "proof"),
  c("needles", "temple", "scales"),
  c("droste", "umbrella", "aiSad"),
  { ...c("pixel", undefined, "ai"), size: 1.1, tilt: 0 },
  { ...c("contour", undefined, "one"), size: 1.1, tilt: 0 },
];
