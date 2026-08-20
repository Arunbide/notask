"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  Plus,
  FileText,
  CheckSquare,
  Clock,
  LayoutGrid,
  ChevronRight,
} from "lucide-react";
import { formatDate } from "@/lib/utils";
import { CreateWorkspaceDialog } from "@/components/workspace/create-workspace-dialog";

const stagger = {
  animate: { transition: { staggerChildren: 0.06 } },
};
const fadeUpInitial = { opacity: 0, y: 10 };
const fadeUpAnimate = { opacity: 1, y: 0 };
const fadeUpTransition = { duration: 0.35 };

type Workspace = {
  id: string;
  name: string;
  icon: string;
  color: string;
  _count: { pages: number; tasks: number };
};
type Page = {
  id: string;
  title: string;
  icon: string;
  workspaceId: string;
  updatedAt: Date;
  workspace: { name: string; icon: string };
};
type Task = {
  id: string;
  title: string;
  priority: string;
  workspaceId: string;
  workspace: { name: string };
};

const PRIORITY_COLORS: Record<string, { dot: string; label: string }> = {
  urgent: { dot: "bg-red-500",    label: "Urgent" },
  high:   { dot: "bg-orange-400", label: "High" },
  medium: { dot: "bg-yellow-400", label: "Medium" },
  low:    { dot: "bg-slate-400",  label: "Low" },
};

export function DashboardClient({
  firstName,
  workspaces,
  recentPages,
  recentTasks,
}: {
  firstName: string;
  workspaces: Workspace[];
  recentPages: Page[];
  recentTasks: Task[];
}) {
  const totalPages = workspaces.reduce((a, w) => a + w._count.pages, 0);
  const totalTasks = workspaces.reduce((a, w) => a + w._count.tasks, 0);

  const stats = [
    { label: "Workspaces", value: workspaces.length, icon: LayoutGrid },
    { label: "Pages",      value: totalPages,        icon: FileText },
    { label: "Tasks",      value: totalTasks,        icon: CheckSquare },
    { label: "Open",       value: recentTasks.length, icon: Clock },
  ];

  return (
    <div className="max-w-4xl mx-auto px-8 py-12">
      {/* Greeting */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="mb-10"
      >
        <h1 className="text-[28px] font-bold text-foreground tracking-tight mb-1">
          Good morning, {firstName}
        </h1>
        <p className="text-[14px] text-muted-foreground">
          Here&apos;s an overview of your workspace.
        </p>
      </motion.div>

      {/* Stats */}
      <motion.div
        variants={stagger}
        initial="initial"
        animate="animate"
        className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-10"
      >
        {stats.map(({ label, value, icon: Icon }) => (
          <motion.div
            key={label}
            initial={fadeUpInitial}
            animate={fadeUpAnimate}
            transition={fadeUpTransition}
            className="hover-lift bg-card border border-border rounded-xl p-4 flex flex-col gap-3"
            style={{ boxShadow: "var(--shadow-xs)" }}
          >
            <Icon className="w-4 h-4 text-muted-foreground" />
            <div>
              <div className="text-[26px] font-semibold text-foreground leading-none">{value}</div>
              <div className="text-[12px] text-muted-foreground mt-1">{label}</div>
            </div>
          </motion.div>
        ))}
      </motion.div>

      {/* Two-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Workspaces */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.18, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[13px] font-semibold text-foreground uppercase tracking-wide">
              Workspaces
            </h2>
            <CreateWorkspaceDialog>
              <button className="pressable flex items-center gap-1 rounded-md px-2 py-1 text-[12px] text-muted-foreground hover:text-foreground hover:bg-accent transition-colors">
                <Plus className="w-3 h-3" /> New
              </button>
            </CreateWorkspaceDialog>
          </div>

          {workspaces.length === 0 ? (
            <div className="border-2 border-dashed border-border rounded-xl p-8 text-center">
              <p className="text-[13px] text-muted-foreground mb-3">No workspaces yet</p>
              <CreateWorkspaceDialog>
                <button className="pressable inline-flex items-center gap-1.5 bg-primary text-primary-foreground text-[13px] px-4 py-2 rounded-[6px] hover:bg-primary/88 transition-all duration-100 active:scale-[0.97]">
                  <Plus className="w-3.5 h-3.5" /> Create workspace
                </button>
              </CreateWorkspaceDialog>
            </div>
          ) : (
            <div className="space-y-1">
              {workspaces.map((ws, i) => (
                <motion.div
                  key={ws.id}
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 + i * 0.05, duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                >
                  <Link
                    href={`/workspace/${ws.id}`}
                    className="pressable group flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-accent transition-all duration-100"
                  >
                    <div
                      className="w-7 h-7 rounded-md flex items-center justify-center text-[14px] flex-shrink-0"
                      style={{ backgroundColor: (ws.color ?? "#e2e8f0") + "28" }}
                    >
                      {ws.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-[13px] font-medium text-foreground truncate">{ws.name}</div>
                      <div className="text-[11px] text-muted-foreground">
                        {ws._count.pages}p · {ws._count.tasks}t
                      </div>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/40 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </Link>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Right column */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.24, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-8"
        >
          {/* Recent pages */}
          <div>
            <h2 className="text-[13px] font-semibold text-foreground uppercase tracking-wide mb-3">
              Recent Pages
            </h2>
            {recentPages.length === 0 ? (
              <p className="text-[13px] text-muted-foreground">No pages yet</p>
            ) : (
              <div className="space-y-0.5">
                {recentPages.map((page) => (
                  <Link
                    key={page.id}
                    href={`/workspace/${page.workspaceId}/page/${page.id}`}
                    className="pressable flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-accent transition-all duration-100 group"
                  >
                    <span className="text-[14px] flex-shrink-0">{page.icon}</span>
                    <div className="flex-1 min-w-0">
                      <div className="text-[13px] font-medium text-foreground truncate group-hover:text-foreground">{page.title}</div>
                      <div className="text-[11px] text-muted-foreground">{formatDate(page.updatedAt)}</div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Open tasks */}
          <div>
            <h2 className="text-[13px] font-semibold text-foreground uppercase tracking-wide mb-3">
              Open Tasks
            </h2>
            {recentTasks.length === 0 ? (
              <p className="text-[13px] text-muted-foreground">No open tasks</p>
            ) : (
              <div className="space-y-0.5">
                {recentTasks.map((task) => {
                  const p = PRIORITY_COLORS[task.priority] ?? PRIORITY_COLORS.medium;
                  return (
                    <Link
                      key={task.id}
                      href={`/workspace/${task.workspaceId}/tasks`}
                      className="pressable flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-accent transition-all duration-100"
                    >
                      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${p.dot}`} />
                      <div className="flex-1 min-w-0">
                        <div className="text-[13px] font-medium text-foreground truncate">{task.title}</div>
                        <div className="text-[11px] text-muted-foreground">{task.workspace.name}</div>
                      </div>
                      <span className="text-[11px] text-muted-foreground">{p.label}</span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
