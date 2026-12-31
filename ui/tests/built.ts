/** The finished page, opened up for the tests: what a reader gets, not what the build was meant to make. */
import { readFileSync } from "node:fs";
import { type Pack, bytes, unpack } from "../src/data.ts";
import { BYTES, unpackPicture } from "../src/picture/recipe.ts";

export const page = readFileSync(process.env.PAGE ?? new URL("../index.html", import.meta.url), "utf8");
export const pack = JSON.parse(page.split('<script id="data" type="application/json">')[1]!.split("</script>")[0]!) as Pack;
export const links = unpack(pack), N = links.length;
const raw = bytes(pack.pictures);
/** One for every link, then one for every topic, then the two covers. */
export const pictures = Array.from({ length: raw.length / BYTES }, (_, i) => unpackPicture(raw, i));
export const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
