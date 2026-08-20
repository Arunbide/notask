import Link from "next/link";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  CalendarDays,
  CheckSquare,
  CircleCheck,
  FileText,
  Layout,
  MessageSquare,
  Sparkles,
  Users,
  Zap,
} from "lucide-react";

const boardColumns = [
  {
    title: "Plan",
    dot: "bg-slate-400",
    rail: "bg-slate-400/70",
    tasks: ["Define launch scope", "Write product notes", "Prep the checklist"],
  },
  {
    title: "Build",
    dot: "bg-amber-400",
    rail: "bg-amber-400/80",
    tasks: ["Polish task details", "Connect production auth", "Review mobile flow"],
  },
  {
    title: "Ship",
    dot: "bg-emerald-400",
    rail: "bg-emerald-400/80",
    tasks: ["Publish workspace", "Share release notes", "Close launch tasks"],
  },
];

const workflow = [
  {
    icon: FileText,
    title: "Write the context",
    desc: "Keep specs, decisions, and working notes beside the tasks they explain.",
  },
  {
    icon: CheckSquare,
    title: "Move the work",
    desc: "Boards stay clean, priorities are visible, and every task opens into a focused detail view.",
  },
  {
    icon: MessageSquare,
    title: "Discuss in place",
    desc: "Comments, owners, dates, and status live together so handoffs stay easy to follow.",
  },
];

const features = [
  {
    icon: CalendarDays,
    title: "Compact due dates",
    desc: "Quick date chips and tighter controls keep scheduling from taking over the modal.",
  },
  {
    icon: Layout,
    title: "Boards plus pages",
    desc: "Plan in pages, execute on boards, and keep both views close enough to feel like one workspace.",
  },
  {
    icon: Users,
    title: "Separated workspaces",
    desc: "Personal work, client projects, and team plans each get their own calm home.",
  },
  {
    icon: Zap,
    title: "Fast little touches",
    desc: "Buttons, cards, filters, and rows respond with small motion so the app feels more alive.",
  },
];

export default async function LandingPage() {
  const session = await auth();
  if (session?.user) redirect("/dashboard");

  return (
    <div className="dark min-h-screen w-full max-w-full overflow-x-clip bg-background text-foreground">
      <nav className="sticky top-0 z-50 border-b border-white/10 bg-[#111111]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full min-w-0 max-w-6xl items-center justify-between px-5 sm:px-6">
          <Link href="/" className="pressable flex shrink-0 items-center gap-2 rounded-md">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[#111111] shadow-sm">
              <CheckSquare className="h-4 w-4" />
            </div>
            <span className="text-lg font-bold tracking-tight text-white">Notask</span>
          </Link>

          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <Link
              href="/login"
              className="pressable rounded-md px-2 py-2 text-sm text-white/55 transition-colors hover:bg-white/8 hover:text-white sm:px-3"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="pressable inline-flex h-9 items-center gap-1.5 rounded-md bg-white px-3 text-sm font-semibold text-[#111111] shadow-lg shadow-black/30 transition-colors hover:bg-white/90 sm:px-3.5"
            >
              <span className="sm:hidden">Start</span>
              <span className="hidden sm:inline">Get started</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </nav>

      <main className="w-full min-w-0">
        <section className="relative w-full min-w-0 border-b border-white/10 bg-[#111111]">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(255,255,255,0.11),transparent_32%)]" />
          <div className="relative mx-auto flex min-h-[calc(100vh-176px)] w-full min-w-0 max-w-6xl flex-col px-5 pb-10 pt-9 sm:px-6 sm:pb-12 sm:pt-12">
            <div className="reveal-soft relative mx-auto w-full min-w-0 max-w-5xl">
              <div className="w-full min-w-0 overflow-hidden rounded-xl border border-white/10 bg-[#151515]/92 p-3 shadow-2xl shadow-black/40">
                <div className="grid min-w-0 gap-3 lg:grid-cols-[330px_1fr]">
                  <aside className="hidden min-h-[250px] rounded-lg border border-white/8 bg-[#111111] p-3 lg:block">
                    <div className="mb-5 flex items-center gap-2">
                      <div className="flex h-7 w-7 items-center justify-center rounded-md bg-white/55 text-xs font-bold text-[#111111]">
                        N
                      </div>
                      <div className="space-y-1">
                        <div className="h-2 w-20 rounded-full bg-white/18" />
                        <div className="h-2 w-14 rounded-full bg-white/10" />
                      </div>
                    </div>
                    {["Project brief", "Launch board", "Team notes", "Release checklist"].map((item, index) => (
                      <div
                        key={item}
                        className={`mb-2 flex items-center gap-2 rounded-md px-2.5 py-2 text-xs ${
                          index === 1 ? "bg-white/7 text-white" : "text-white/45"
                        }`}
                      >
                        <span className="h-2 w-2 rounded-full bg-white/18" />
                        <span className="h-2 flex-1 rounded-full bg-current opacity-30" />
                      </div>
                    ))}
                  </aside>

                  <div className="grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
                    {boardColumns.map((column, index) => (
                      <div
                        key={column.title}
                        className={`min-w-0 rounded-lg border border-white/8 bg-[#111111] p-2.5 ${
                          index === 2 ? "hidden sm:block" : ""
                        }`}
                      >
                        <div className="mb-3 flex min-w-0 items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <span className={`h-2 w-2 shrink-0 rounded-full ${column.dot}`} />
                            <span className="truncate text-[11px] font-semibold uppercase tracking-wide text-white/48">
                              {column.title}
                            </span>
                          </div>
                          <span className="shrink-0 text-[11px] text-white/38">{column.tasks.length}</span>
                        </div>

                        <div className="space-y-2">
                          {column.tasks.map((task) => (
                            <div
                              key={task}
                              className="hover-lift min-w-0 rounded-md border border-white/8 bg-white/[0.035] p-2.5"
                            >
                              <div className="mb-2 h-1.5 rounded-full bg-white/15" />
                              <div className="h-1.5 w-2/3 rounded-full bg-white/9" />
                              <div className={`mt-4 h-1.5 w-10 max-w-full rounded-full ${column.rail}`} />
                              <div className="mt-3 hidden truncate text-[11px] leading-4 text-white/42 sm:block">
                                {task}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="absolute inset-x-0 -bottom-4 flex justify-center px-4">
                <div className="inline-flex w-fit max-w-[calc(100%-2rem)] items-center gap-2 rounded-full border border-white/12 bg-[#111111]/95 px-3 py-1.5 text-xs text-white/58 shadow-xl shadow-black/40 backdrop-blur">
                  <Sparkles className="h-3 w-3 shrink-0 text-amber-400" />
                  <span className="truncate">Workspaces, docs, and tasks in one calm place</span>
                </div>
              </div>
            </div>

            <div className="reveal-soft mx-auto mt-14 w-full min-w-0 max-w-3xl text-center">
              <h1 className="text-5xl font-bold leading-[0.98] tracking-tight text-white sm:text-6xl md:text-7xl">
                Notask
              </h1>
              <p className="mx-auto mt-5 max-w-2xl px-1 text-base leading-7 text-white/55 sm:text-lg">
                A focused workspace for planning tasks, writing context, and moving projects from idea to done without the usual clutter.
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href="/signup"
                  className="pressable inline-flex h-11 items-center gap-2 rounded-md bg-white px-6 text-sm font-semibold text-[#111111] shadow-xl shadow-black/35 transition-colors hover:bg-white/90"
                >
                  Start free
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/login"
                  className="pressable inline-flex h-11 items-center rounded-md border border-white/12 bg-white/[0.035] px-6 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-white/8"
                >
                  Sign in
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="border-b border-white/10 bg-[#111111]">
          <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-5 py-16 sm:px-6 lg:grid-cols-[0.85fr_1.15fr]">
            <div>
              <div className="mb-4 inline-flex h-9 w-9 items-center justify-center rounded-md border border-white/10 bg-white/[0.045]">
                <CircleCheck className="h-4 w-4 text-emerald-400" />
              </div>
              <h2 className="max-w-md text-3xl font-bold leading-tight text-white sm:text-4xl">
                Built for the work after the plan
              </h2>
              <p className="mt-4 max-w-md text-sm leading-6 text-white/52">
                Notask keeps the product feeling quiet and direct: fewer setup screens, fewer distractions, and better feedback when you interact with the app.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {workflow.map(({ icon: Icon, title, desc }) => (
                <div key={title} className="hover-lift rounded-lg border border-white/10 bg-white/[0.035] p-5">
                  <div className="mb-5 flex h-9 w-9 items-center justify-center rounded-md bg-white text-[#111111]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="font-semibold text-white">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-white/48">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-[#111111]">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-6">
            <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-3xl font-bold leading-tight text-white">Small details, better flow</h2>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-white/52">
                  The interface now puts more care into the places people touch most often.
                </p>
              </div>
              <Link
                href="/signup"
                className="pressable inline-flex h-10 w-fit items-center gap-2 rounded-md border border-white/12 bg-white/[0.035] px-4 text-sm font-semibold text-white transition-colors hover:bg-white/8"
              >
                Try Notask
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {features.map(({ icon: Icon, title, desc }) => (
                <div key={title} className="hover-lift rounded-lg border border-white/10 bg-white/[0.035] p-5">
                  <div className="mb-4 flex h-9 w-9 items-center justify-center rounded-md bg-white/8 text-white">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="font-semibold text-white">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-white/48">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/10 bg-[#111111] py-7">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 text-xs text-white/45 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-white text-[#111111]">
              <CheckSquare className="h-3 w-3" />
            </div>
            <span className="font-semibold text-white">Notask</span>
          </div>
          <p>Copyright {new Date().getFullYear()} Notask. Built with Next.js.</p>
        </div>
      </footer>
    </div>
  );
}
