"use client";

import { startTransition, useEffect, useRef, useState, type FormEvent } from "react";
import { ToolResult, ToolResultSkeleton, type ToolKind } from "./ToolResult";
import { track } from "@/lib/analytics/track";
import { isAutomatedBrowser, queryFromSearch, sharedToolGet } from "@/lib/tools/auto-check";

const API: Record<ToolKind, string> = { ssl: "/api/tools/ssl", domain: "/api/tools/domain", down: "/api/tools/down" };

type Props = {
  kind: ToolKind;
  label: string;
  placeholder: string;
  button: string;
  initial?: string;
  locked?: boolean;
  /** Run the initial (or locked) value once after mount, e.g. /is-down/<site>. */
  autorun?: boolean;
  checkingLabel?: string;
  /** Where the checker sits: the tool pages, or a single /is-down/<site> page. */
  surface?: "tool" | "is-down";
};

const STATUS: Record<ToolKind, string> = {
  down: "Checking status…",
  ssl: "Reading the certificate…",
  domain: "Looking up the registration…",
};

/**
 * Public checker: one field, one button. The request is a GET so a repeat lookup can be served
 * from cache; ?q= (or ?url=) in the address bar pre-fills and runs the check (shareable links).
 */
export function ToolForm({
  kind,
  label,
  placeholder,
  button,
  initial,
  locked,
  autorun,
  checkingLabel,
  surface = "tool",
}: Props) {
  const [value, setValue] = useState(initial ?? "");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const seq = useRef(0);
  const area = useRef<HTMLDivElement>(null);

  async function run(q: string) {
    const v = q.trim();
    if (!v) return setError("Enter a domain, e.g. example.com.");
    setValue(v);
    const id = ++seq.current;
    setError(null);
    setLoading(true);
    setResult(null);
    try {
      const res = await sharedToolGet(`${API[kind]}?q=${encodeURIComponent(v)}`);
      if (id !== seq.current) return;
      if (!res.ok) setError(typeof res.data.error === "string" ? res.data.error : "The check failed. Please try again.");
      else {
        // Rendering the result is not urgent: keep the page responsive to taps while it paints.
        startTransition(() => setResult(res.data));
        track("tool_check", { tool: kind, surface });
        if (!locked) {
          const url = new URL(window.location.href);
          url.searchParams.delete("url");
          url.searchParams.set("q", v);
          window.history.replaceState(null, "", url);
        }
      }
    } catch {
      if (id === seq.current) setError("Network error. Check your connection and try again.");
    } finally {
      if (id === seq.current) setLoading(false);
    }
  }

  useEffect(() => {
    if (isAutomatedBrowser(navigator.userAgent, navigator.webdriver)) return;
    const fromBar = locked ? "" : queryFromSearch(window.location.search);
    const start = fromBar || (autorun ? (initial ?? "").trim() : "");
    if (!start) return;
    // After paint so SSR / first client HTML stay identical; rAF also drops the
    // Strict Mode setup effect before it can start a second check.
    const frame = requestAnimationFrame(() => { void run(start); });
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function submit(e: FormEvent) {
    e.preventDefault();
    void run(value);
    // On phones the answer lands below the fold: bring it up so nobody keeps tapping the button.
    requestAnimationFrame(() => {
      const el = area.current;
      if (!el || el.getBoundingClientRect().top < window.innerHeight * 0.6) return;
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "center" });
    });
  }

  const id = `tool-${kind}`;
  const pending = checkingLabel ?? STATUS[kind];
  return (
    <div>
      <form onSubmit={submit} noValidate aria-busy={loading}>
        <label htmlFor={id} className="text-sm font-medium text-ink">{label}</label>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          <input
            id={id}
            name="q"
            type="text"
            inputMode="url"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder={placeholder}
            value={value}
            readOnly={locked}
            onChange={(e) => {
              if (locked) return;
              setValue(e.target.value);
              if (error) setError(null);
            }}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${id}-error` : undefined}
            className={`block w-full min-w-0 flex-1 rounded-none border bg-bg px-3 py-3 text-base text-ink placeholder:text-muted/70 outline-none transition focus:ring-2 ${locked ? "cursor-default " : ""}${
              error ? "border-danger focus:ring-danger/20" : "border-rule focus:border-accent focus:ring-accent/20"
            }`}
          />
          <button
            type="submit"
            disabled={loading}
            aria-busy={loading}
            className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 bg-accent px-6 text-sm font-medium text-white hover:bg-accent-hover disabled:cursor-wait disabled:opacity-70 sm:min-w-[9.5rem]"
          >
            {loading && <span aria-hidden className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
            {loading ? "Checking…" : result ? "Check again" : button}
          </button>
        </div>
        {error && (
          <p id={`${id}-error`} role="alert" className="mt-2 text-sm font-medium text-danger">{error}</p>
        )}
      </form>
      <div ref={area}>
        {loading && <ToolResultSkeleton label={pending} />}
        {result && <ToolResult kind={kind} data={result} surface={surface} />}
      </div>
    </div>
  );
}
