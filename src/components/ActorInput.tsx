"use client";

import { useState } from "react";
import { IconX } from "@tabler/icons-react";
import Avatar from "./Avatar";
import { usePeople } from "@/lib/people";

// Type a name, pick from the admin-made people list; selected actors show as removable chips.
export default function ActorInput({ value, onChange }: { value: string[]; onChange: (slugs: string[]) => void }) {
  const people = usePeople();
  const [q, setQ] = useState("");
  const [focus, setFocus] = useState(false);
  const [active, setActive] = useState(0);

  const bySlug = new Map(people.map((p) => [p.slug, p]));
  const term = q.trim().toLowerCase();
  const suggestions = term
    ? people.filter((p) => !value.includes(p.slug) && p.name.toLowerCase().includes(term)).slice(0, 8)
    : [];

  function add(slug: string) {
    onChange([...value, slug]);
    setQ("");
    setActive(0);
  }

  function onKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, suggestions.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter" && suggestions[active]) {
      e.preventDefault();
      add(suggestions[active].slug);
    } else if (e.key === "Backspace" && !q && value.length) {
      onChange(value.slice(0, -1));
    }
  }

  return (
    <div className="relative">
      <div className="field flex min-h-[46px] flex-wrap items-center gap-1.5 !py-1.5">
        {value.map((slug) => {
          const p = bySlug.get(slug);
          return (
            <span key={slug} className="flex items-center gap-1.5 rounded-full bg-fg/10 py-0.5 pl-0.5 pr-2 text-xs font-semibold">
              <Avatar name={p?.name ?? slug} url={p?.avatar_url ?? null} size={22} />
              {p?.name ?? slug}
              <button type="button" aria-label={`Hapus ${p?.name ?? slug}`} onClick={() => onChange(value.filter((s) => s !== slug))}>
                <IconX size={13} className="muted hover:text-fg" />
              </button>
            </span>
          );
        })}
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setActive(0);
          }}
          onKeyDown={onKey}
          onFocus={() => setFocus(true)}
          onBlur={() => setTimeout(() => setFocus(false), 150)}
          placeholder={value.length ? "Tambah aktor lain" : "Ketik nama aktor"}
          className="min-w-[140px] flex-1 bg-transparent py-1 text-sm outline-none"
        />
      </div>

      {focus && term && (
        <div className="absolute left-0 right-0 top-full z-20 mt-1 rounded-xl border border-fg/10 bg-surface p-1.5 shadow-xl">
          {suggestions.length === 0 ? (
            <p className="muted px-2 py-2 text-xs">Tidak ada aktor bernama &quot;{q.trim()}&quot;. Admin bisa membuatnya di panel admin.</p>
          ) : (
            suggestions.map((p, i) => (
              <button
                key={p.slug}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => add(p.slug)}
                className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left ${i === active ? "bg-fg/10" : "hover:bg-fg/5"}`}
              >
                <Avatar name={p.name} url={p.avatar_url} size={28} />
                <span className="truncate text-sm font-semibold">{p.name}</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
