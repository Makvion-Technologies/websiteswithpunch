import { ToolsSignedInShell } from "@/components/dash/ToolsSignedInShell";

/** Keeps /tools pages static for guests and search engines; signed-in visitors get the app sidebar. */
export default function ToolsLayout({ children }: { children: React.ReactNode }) {
  return <ToolsSignedInShell>{children}</ToolsSignedInShell>;
}
