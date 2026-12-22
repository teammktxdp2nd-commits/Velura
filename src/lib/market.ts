export const MARKET_COOKIE = "velura_market";
export const MARKET_PATHS = { ph: "/", my: "/my" } as const;
export const MALAYSIA_PATH_HEADER = "x-velura-malaysia-page";

export function isMarket(value: string | undefined): value is keyof typeof MARKET_PATHS {
  return value === "ph" || value === "my";
}

const myr = new Intl.NumberFormat("ms-MY", {
  style: "currency",
  currency: "MYR",
});

export function ringgit(sen: number) {
  return myr.format(sen / 100);
}
