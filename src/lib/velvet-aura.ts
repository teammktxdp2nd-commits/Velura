export const AURA_PRODUCT = "AL62";

export const AURA_COLORS = [
  { id: "be", name: "Beige", tl: "Beige", hex: "#d8b9a0" },
  { id: "nau-xam", name: "Taupe", tl: "Taupe", hex: "#857267" },
  { id: "den", name: "Black", tl: "Itim", hex: "#242022" },
] as const;

export type AuraColor = (typeof AURA_COLORS)[number]["id"];

export function auraPhoto(color: AuraColor, angle: number) {
  return `/products/velvet-aura/${color}-${angle}.webp`;
}

export function auraColorFor(value: string | null | undefined): AuraColor | undefined {
  const name = value?.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/đ/g, "d").replace(/[^a-z]/g, "") ?? "";
  if (["black", "den", "đen", "itim"].includes(name)) return "den";
  if (["beige", "nude", "skin", "be", "kem"].includes(name)) return "be";
  if (["taupe", "nauxam", "brown", "nau", "grey", "gray", "coffee", "mocha", "cafe", "caphé", "khaki"].includes(name)) return "nau-xam";
}

