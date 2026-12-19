import "./globals.css";
export const metadata = {
  title: "Weave — Run coding agents on your Mac",
  description:
    "Plan a change, run coding agents in parallel worktrees and review their work together in Weave.",
};
export default function Layout({ children }) {
  return (
    <html lang="en">
      <body id="top">{children}</body>
    </html>
  );
}
