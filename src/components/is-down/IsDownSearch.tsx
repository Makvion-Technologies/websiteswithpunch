"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { searchSites, type SearchHit } from "@/content/is-down/search";
import { checkHostFromQuery, offerCheckHost } from "@/content/is-down/typed-domain";
import { useUrlLib } from "@/lib/url-lazy";

type SiteOption = { kind: "site"; id: string } & SearchHit;
type CheckOption = { kind: "check"; id: string; host: string };
type Option = SiteOption | CheckOption;

function hrefFor(option: Option): string {
  if (option.kind === "site") return `/is-down/${option.host}`;
  return `/tools/website-down-checker?q=${encodeURIComponent(option.host)}`;
}

/**
 * Client-only type-ahead on the /is-down hub. The category lists below stay
 * server-rendered and are not filtered, so first paint and hydration stay in sync.
 *
 * Listed matches go to /is-down/<host>. A typed domain that is not already in
 * the list offers "Check <host>", which opens the website down checker with ?q=
 * so the input is filled and the check runs — no retyping, and no thin
 * indexable /is-down pages for arbitrary domains.
 */
export function IsDownSearch() {
  const router = useRouter();
  const urlLib = useUrlLib();
  const uid = useId();
  const inputId = `${uid}-q`;
  const listId = `${uid}-list`;
  const rootRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const hits = searchSites(query);
  const q = query.trim();
  const checkHost = offerCheckHost(checkHostFromQuery(query, urlLib?.normalizeSiteUrl), hits);
  const options: Option[] = [
    ...hits.map((hit, i) => ({ kind: "site" as const, id: `${listId}-${i}`, ...hit })),
    ...(checkHost
      ? [{ kind: "check" as const, id: `${listId}-check`, host: checkHost }]
      : []),
  ];
  const show = open && q.length > 0;
  const current = options.length ? options[Math.min(active, options.length - 1)] : undefined;

  function go(option: Option) {
    router.push(hrefFor(option));
  }

  function onChange(value: string) {
    setQuery(value);
    setActive(0);
    setOpen(true);
  }

  function onKey(e: KeyboardEvent<HTMLInputElement>) {
    const n = options.length;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      if (n) setActive((i) => (i + 1) % n);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      if (n) setActive((i) => (i - 1 + n) % n);
    } else if (e.key === "Home" && show && n) {
      e.preventDefault();
      setActive(0);
    } else if (e.key === "End" && show && n) {
      e.preventDefault();
      setActive(n - 1);
    } else if (e.key === "Escape") {
      e.preventDefault();
      if (open) setOpen(false);
      else setQuery("");
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (current) go(current);
  }

  return (
    <div ref={rootRef} className="relative z-30 mt-8">
      <form onSubmit={onSubmit} autoComplete="off">
        <label htmlFor={inputId} className="text-sm font-medium text-ink">
          Search sites
        </label>
        <div className="relative mt-2">
          <svg
            aria-hidden
            viewBox="0 0 16 16"
            fill="none"
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
          >
            <circle cx="6.5" cy="6.5" r="4.5" stroke="currentColor" strokeWidth="1.5" />
            <path d="M10 10l4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <input
            id={inputId}
            type="text"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={show}
            aria-controls={listId}
            aria-activedescendant={show && current ? current.id : undefined}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="Instagram, SBI, or example.com…"
            value={query}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={onKey}
            onFocus={() => setOpen(true)}
            onBlur={(e) => {
              if (!rootRef.current?.contains(e.relatedTarget as Node)) setOpen(false);
            }}
            className="block w-full rounded-none border border-rule bg-bg py-3 pl-10 pr-3 text-base text-ink placeholder:text-muted/70 outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20"
          />
        </div>
      </form>
      <div
        id={listId}
        hidden={!show}
        className="absolute z-20 mt-1 max-h-[min(20rem,70vh)] w-full overflow-y-auto border border-rule bg-bg shadow-lg"
      >
        {show && options.length > 0 && (
          <ul role="listbox" aria-label="Matching sites">
            {options.map((option, i) => (
              <li
                key={option.id}
                role="presentation"
                className={option.kind === "check" && hits.length > 0 ? "border-t border-rule" : undefined}
              >
                {option.kind === "site" ? (
                  <ResultLink
                    hit={option}
                    id={option.id}
                    active={option.id === current?.id}
                    onActive={() => setActive(i)}
                  />
                ) : (
                  <CheckLink
                    host={option.host}
                    id={option.id}
                    href={hrefFor(option)}
                    active={option.id === current?.id}
                    onActive={() => setActive(i)}
                  />
                )}
              </li>
            ))}
          </ul>
        )}
        {show && options.length === 0 && <Hint />}
      </div>
    </div>
  );
}

function ResultLink({
  hit,
  id,
  active,
  onActive,
}: {
  hit: SearchHit;
  id: string;
  active: boolean;
  onActive: () => void;
}) {
  return (
    <Link
      id={id}
      role="option"
      aria-selected={active}
      href={`/is-down/${hit.host}`}
      onMouseEnter={onActive}
      onMouseDown={(e) => e.preventDefault()}
      className={`block px-3 py-2.5 ${active ? "bg-accent-soft" : "bg-bg hover:bg-surface"}`}
    >
      <span className="font-display text-sm font-medium text-ink">Is {hit.name} down?</span>
      <span className="mt-0.5 block truncate text-xs text-muted">
        {hit.host} · {hit.catLabel}
      </span>
    </Link>
  );
}

function CheckLink({
  host,
  id,
  href,
  active,
  onActive,
}: {
  host: string;
  id: string;
  href: string;
  active: boolean;
  onActive: () => void;
}) {
  return (
    <Link
      id={id}
      role="option"
      aria-selected={active}
      href={href}
      onMouseEnter={onActive}
      onMouseDown={(e) => e.preventDefault()}
      className={`block px-3 py-2.5 ${active ? "bg-accent-soft" : "bg-bg hover:bg-surface"}`}
    >
      <span className="font-display text-sm font-medium text-ink">
        Check <span className="break-all">{host}</span>
      </span>
      <span className="mt-0.5 block text-xs text-muted">Live status check on this address</span>
    </Link>
  );
}

function Hint() {
  return (
    <p className="px-3 py-3 text-sm leading-relaxed text-muted">
      Type a full domain like example.com
    </p>
  );
}
