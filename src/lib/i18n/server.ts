import "server-only";
import { cookies } from "next/headers";
import { DICTS, LANG_COOKIE, LANGS, type Lang } from "./dict";

export async function getLang(): Promise<Lang> {
  const c = (await cookies()).get(LANG_COOKIE)?.value;
  return (LANGS as readonly string[]).includes(c ?? "") ? (c as Lang) : "en";
}

export async function getDict() {
  const lang = await getLang();
  return { lang, t: DICTS[lang] };
}
