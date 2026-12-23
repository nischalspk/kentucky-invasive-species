import type { Photos } from "../data";
import { el, link } from "./dom";

/** A species photo with its photographer and licence underneath. */
export function photo(photos: Photos, key: string, name: string) {
  const info = photos[key];
  if (!info) return el("figure", { class: "no-photo" }, el("figcaption", {}, "No openly licensed photo"));
  return el(
    "figure",
    {},
    el("img", { src: `${import.meta.env.BASE_URL}${info.file}`, alt: name, loading: "lazy" }),
    el("figcaption", {}, link(info.source, info.author), " · ", link(info.licenseUrl, info.license)),
  );
}
