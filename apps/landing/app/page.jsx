"use client";
import { useEffect, useState } from "react";
import {
  AnimatePresence,
  motion,
  MotionConfig,
  useReducedMotion,
} from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  ArrowUp,
  Download,
  Menu,
  X,
  GitBranch,
  GitMerge,
  House,
  Plus,
  Search,
  Settings,
  PanelLeft,
  History,
  Check,
  CirclePlus,
  ChevronRight,
  ChevronDown,
  ChevronLeft,
  Play,
  Copy,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { tasks, roles, actions, glyphs } from "./data";

const repo = "https://github.com/vibhuxyz/Orchestra";
const endings = ["on your Mac.", "in parallel.", "in Git worktrees."];
const command = "bun install && bun dev";
function Logo({ word = false }) {
  return (
    <span className={word ? "word" : "mark"} aria-label="Weave" role="img">
      {[...(word ? "WEAVE" : "W")].map((letter, i) => (
        <motion.svg
          key={i}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: i * 0.06 }}
          viewBox={`0 0 ${glyphs[letter][0].length * 7} 35`}
        >
          {glyphs[letter].map((line, y) =>
            [...line].map(
              (bit, x) =>
                bit === "1" && (
                  <rect
                    key={x}
                    x={x * 7}
                    y={y * 7}
                    width={6}
                    height={5.5}
                    fill="currentColor"
                  />
                ),
            ),
          )}
        </motion.svg>
      ))}
    </span>
  );
}
function DownloadButton({ className = "", children }) {
  const url = process.env.NEXT_PUBLIC_DOWNLOAD;
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="sm" className={"download " + className}>
          {children}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle className="text-lg font-semibold">
          Download Weave
        </DialogTitle>
        <DialogDescription className="text-sm text-muted-foreground">
          {url
            ? "For Macs with Apple silicon."
            : "Build the Mac app from the project repository."}
        </DialogDescription>
        <Button asChild className="h-12 justify-between">
          <a href={url || repo + "#readme"} download={!!url}>
            {url ? "Download for Mac" : "Build instructions"}
            <Download size={16} />
          </a>
        </Button>
      </DialogContent>
    </Dialog>
  );
}
function Header() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    function close(e) {
      if (
        e.key === "Escape" ||
        (e.type === "pointerdown" && !e.target.closest("header"))
      )
        setOpen(false);
    }
    document.addEventListener("keydown", close);
    document.addEventListener("pointerdown", close);
    return () => {
      document.removeEventListener("keydown", close);
      document.removeEventListener("pointerdown", close);
    };
  }, []);
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background">
      <div className="bar mx-auto flex h-14 max-w-7xl items-center justify-between px-4 md:px-9">
        <a
          href="#top"
          className="flex"
          aria-label="Weave home"
          onClick={() => setOpen(false)}
        >
          <Logo />
        </a>
        <Button
          size="icon"
          variant="outline"
          className="menu"
          aria-expanded={open}
          aria-controls="links"
          aria-label="Toggle navigation"
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={16} /> : <Menu size={16} />}
        </Button>
        <nav id="links" onClick={() => setOpen(false)}>
          <a href={repo}>GitHub</a>
          <a href={repo + "/issues"}>Talk</a>
          <DownloadButton>Download</DownloadButton>
        </nav>
      </div>
    </header>
  );
}
function Intro() {
  const [index, setIndex] = useState(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) return;
    const id = setInterval(() => {
      if (!document.hidden && scrollY < 500)
        setIndex((i) => (i + 1) % endings.length);
    }, 4500);
    return () => clearInterval(id);
  }, [reduced]);
  return (
    <div className="intro mx-auto max-w-lg text-white">
      <Logo word />
      <h1>
        Run a team of coding agents
        <br />
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            className="inline-block"
            key={index}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            transition={{ duration: 0.2 }}
          >
            {endings[index]}
          </motion.span>
        </AnimatePresence>
      </h1>
      <DownloadButton className="go">
        Download Weave <ArrowRight className="arrow" size={16} />
      </DownloadButton>
    </div>
  );
}
function Worktrees() {
  const [branch, setBranch] = useState(1);
  return (
    <div className="stage work">
      <aside>
        <i className="lights" />
        <strong>
          <Logo /> Weave
        </strong>
        <House /> Home
        <br />
        <Plus /> New chat<small>Worktrees</small>
        <div className="branches">
          {roles.slice(1, 4).map((role, i) => (
            <button
              key={role}
              aria-pressed={branch === i + 1}
              onClick={() => setBranch(i + 1)}
            >
              <GitBranch /> {role}
            </button>
          ))}
        </div>
      </aside>
      <motion.div
        className="output"
        key={branch}
        initial={{ opacity: 0, y: 6 }}
        whileInView={{ opacity: 1, y: 0 }}
      >
        <strong>
          <GitBranch /> weave/{roles[branch].toLowerCase()}
        </strong>
        <p>› Creating worktree</p>
        <p>› Checking out branch</p>
        <p>
          <Check /> {actions[branch]}
        </p>
      </motion.div>
    </div>
  );
}
function Terminal() {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt("Copy command", command);
    }
  }
  return (
    <>
      <div className="stage terminal">
        <div>
          <i className="lights" />
          <pre>
            {"$ " +
              command +
              "\n\n✓ Dependencies installed\n› Starting Weave desktop…"}
          </pre>
        </div>
      </div>
      <div className="platforms">
        <DownloadButton>
          macOS <ArrowUpRight size={14} />
        </DownloadButton>
        <Button variant="outline" onClick={copy}>
          {copied ? <Check /> : <Copy />}
          {copied ? "Copied" : "Copy command"}
        </Button>
        <Button variant="outline" asChild>
          <a href={repo + "#readme"}>
            Docs <ArrowUpRight />
          </a>
        </Button>
      </div>
    </>
  );
}
function Preview() {
  const [index, setIndex] = useState(0);
  const [title, prompt, plan, result, ...files] = tasks[index];
  return (
    <div className="window" aria-label="Interactive example of a Weave project">
      <aside>
        <div className="toolbar">
          <i className="lights"></i>
          <span>
            <PanelLeft />
            　　 <ChevronLeft />　 <ChevronRight />
          </span>
        </div>
        <strong>
          <Logo /> Weave
        </strong>
        <div className="tools">
          <House />　 Home
          <br />
          <Plus />　 New chat
          <br />
          <Search />　 Search
        </div>
        <small>Pinned</small>
        <p>
          Review auth flow <time>22h</time>
        </p>
        <small>Projects</small>
        <b>
          <ChevronDown />　 Storefront
        </b>
        <div className="tasks">
          {tasks.map(([task], i) => (
            <button
              key={task}
              aria-pressed={i === index}
              onClick={() => setIndex(i)}
            >
              {task}
              <time>{i + 1}h</time>
            </button>
          ))}
        </div>
        <b>
          <ChevronRight />　 Dashboard
        </b>
        <b>
          <ChevronRight />　 Design system
        </b>
        <div className="settings">
          <Settings />　 Settings
        </div>
      </aside>
      <article>
        <div className="toolbar">
          <strong className="title">
            <GitBranch /> {title}
          </strong>
          <span>
            Plan　　 Changes　　 <Plus />
          </span>
          <span>
            <History />　 ⌘　 <PanelLeft />
          </span>
        </div>
        <div className="conversation" aria-live="polite">
          <div className="bubble">{prompt}</div>
          {plan}
          <p>
            <ChevronRight />
            　5 tool calls
          </p>
          <div className="bubble">Make the changes and run the tests</div>
          <p>
            <ChevronRight />
            　17 tool calls, 3 messages
          </p>
          Done. All checks passed.
          <ul>
            <li>{result}</li>
            <li>Added regression tests for {title.toLowerCase()}.</li>
            <li>Verified the changes in the desktop layout.</li>
          </ul>
          <p>
            <Check />
            　12 tests passed　　 <GitBranch /> weave/{files[0].toLowerCase()}
          </p>
        </div>
        <div className="compose">
          Ask Weave to make a change…
          <br />
          <span>
            <CirclePlus />　 Claude Code　
            <ChevronDown />
            　　 Auto
          </span>
          <b>
            <ArrowUp />
          </b>
        </div>
      </article>
      <aside className="files">
        <div className="toolbar">
          <span>
            <GitBranch /> main
          </span>
          <strong>
            <Check /> Ready to merge
          </strong>
          <b>
            <GitMerge /> Merge
          </b>
        </div>
        <div className="tabs">
          All files　　 <strong>Changes</strong>　　 Checks　　 Review
        </div>
        <div className="diff">
          {files
            .flatMap((f) => [f + ".tsx", f + ".test.tsx"])
            .map((f, j) => (
              <div key={f}>
                src/{f}
                <em>
                  +{18 + j * 7} <s>−{j + 2}</s>
                </em>
              </div>
            ))}
        </div>
        <div className="preview">
          <Play />
          <small>Start Dev　 ⌘ D</small>Test your changes here
        </div>
      </aside>
    </div>
  );
}
export default function Page() {
  return (
    <MotionConfig reducedMotion="user">
      <Header />
      <main>
        <div className="sky">
          <Intro />
          <Preview />
        </div>
        <section className="engines">
          <h2>Bring your coding agents</h2>
          <div>
            <b>✳ Claude Code</b>
            <b>◎ Codex</b>
            <b>✦ Gemini</b>
            <b>◯ Grok</b>
          </div>
        </section>
        <div className="features">
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.5 }}
          >
            <h2>One request, several agents.</h2>
            <p>
              Give Weave a task. It starts with one agent and splits independent
              work across the team when it can run in parallel.
            </p>
            <div className="stage team">
              <div>
                {roles.map((role, i) => (
                  <motion.div
                    key={role}
                    initial={{ opacity: 0, y: 6 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.23 }}
                  >
                    <b>{role[0]}</b>
                    {role}
                    <span>{actions[i]}</span>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.section>
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.5 }}
          >
            <h2>A Git worktree for each agent.</h2>
            <p>
              Let one agent change the interface while another writes tests.
              Each works in its own directory, so you can review the changes
              separately.
            </p>
            <Worktrees />
            <a
              className="more"
              href="https://github.com/vibhuxyz/Orchestra#readme"
            >
              Learn more about Weave <ArrowRight className="arrow" size={16} />
            </a>
          </motion.section>
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.5 }}
          >
            <h2>Check the work before you merge.</h2>
            <p>
              Follow the plan, inspect the files each agent changed and see
              which checks passed. Send a follow-up while the run is still
              active.
            </p>
            <div className="stage review">
              <div className="bubble">
                Add keyboard navigation to search and check that Escape closes
                the results.
              </div>
              <div>
                ✳　 Claude Code
                <p>Updated the search field and added keyboard tests.</p>
              </div>
              <div className="bubble">
                Run the tests and check for focus issues.
              </div>
              <div>
                ◎　 Codex
                <p>All 12 tests passed. Focus returns to the search field.</p>
              </div>
              <strong>✓　Ready for review</strong>
            </div>
          </motion.section>
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.5 }}
          >
            <h2>Run Weave on your Mac.</h2>
            <p>
              Download the desktop app or launch it from a local checkout of the
              Weave repository.
            </p>
            <Terminal />
          </motion.section>
        </div>
        <section className="examples wide">
          <div>
            <h2>
              “Find the checkout bug and write a test that reproduces it.”
            </h2>
            <small>01　 Debugging</small>
          </div>
          <div>
            <h2>
              “Update the API and migrate the dashboard to the new response
              format.”
            </h2>
            <small>02　 Parallel changes</small>
          </div>
          <div>
            <h2>“Review the diff for missing permission checks.”</h2>
            <small>03　 Code review</small>
          </div>
          <div>
            <h2>
              “Run the suite and separate existing failures from new ones.”
            </h2>
            <small>04　 Verification</small>
          </div>
        </section>
        <section className="changes">
          <div className="wide">
            <h2>Changelog</h2>
            <p>Recent changes to Weave</p>
            <div className="cards">
              <div>
                <small>209d4b1　 October 21, 2026</small>Identify teammates
                sharing a folder
              </div>
              <div>
                <small>f4af322　 October 21, 2026</small>Preserve the end of
                long prompts
              </div>
              <div>
                <small>5640004　 October 18, 2026</small>Keep your Mac awake
                during team runs
              </div>
            </div>
            <a
              className="more"
              href="https://github.com/vibhuxyz/Orchestra/commits/main/"
            >
              View GitHub history <ArrowRight className="arrow" size={16} />
            </a>
          </div>
        </section>
        <section className="outro">
          <h2>
            Lead your team.
            <br />
            Try Weave.
          </h2>
          <DownloadButton className="go">
            Download Weave <Download size={16} />
          </DownloadButton>
        </section>
      </main>
      <footer className="wide">
        <a href="#top">
          <Logo /> Weave
        </a>
        <a href="https://github.com/vibhuxyz/Orchestra">GitHub</a>
        <a href="https://github.com/vibhuxyz/Orchestra/issues">Talk</a>
      </footer>
    </MotionConfig>
  );
}
