import { CopyButton } from "./CopyButton";

/** Code sample in a blog post: language label, a Copy button, and the code as plain server-rendered text. */
export function CodeBlock({ lang, code }: { lang: string; code: string }) {
  return (
    <div className="mt-6 min-w-0 border border-rule bg-surface">
      <div className="flex items-center justify-between border-b border-rule pl-4 pr-1">
        <p className="label-caps py-2">{lang || "Code"}</p>
        <span className="flex items-center"><CopyButton text={code} /></span>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-relaxed text-ink">
        <code>{code}</code>
      </pre>
    </div>
  );
}
