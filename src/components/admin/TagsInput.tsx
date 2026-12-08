"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { useT } from "./I18nProvider";
import { inputCls } from "./ui";

/** Free-text tag chips; value is posted as JSON in a hidden input. */
export function TagsInput({ name, initial, suggestions = [] }: { name: string; initial: string[]; suggestions?: string[] }) {
  const t = useT();
  const [tags, setTags] = useState(initial);
  const [text, setText] = useState("");
  const add = (v: string) => {
    const s = v.trim().slice(0, 40);
    if (s && !tags.includes(s)) setTags([...tags, s]);
    setText("");
  };
  const allSuggestions = [...new Set([...suggestions, ...t.customers.tagSuggestions])].filter((s) => !tags.includes(s));
  return (
    <div>
      <input type="hidden" name={name} value={JSON.stringify(tags)} />
      <div className="flex flex-wrap gap-1.5">
        {tags.map((tg) => (
          <span key={tg} className="inline-flex items-center gap-1 rounded-full bg-espresso px-2.5 py-1 text-xs text-cream">
            {tg}
            <button type="button" onClick={() => setTags(tags.filter((x) => x !== tg))} aria-label={`${t.common.delete} ${tg}`}>
              <X className="size-3" />
            </button>
          </span>
        ))}
      </div>
      <input
        className={`${inputCls} mt-2`}
        value={text}
        placeholder={t.customers.tagPh}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            add(text);
          }
        }}
        onBlur={() => text && add(text)}
      />
      <p className="mt-1 text-xs text-mocha">{t.customers.tagsHint}</p>
      {allSuggestions.length ? (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {allSuggestions.slice(0, 12).map((s) => (
            <button key={s} type="button" className="chip px-2.5 py-1 text-xs" onClick={() => add(s)}>
              + {s}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
