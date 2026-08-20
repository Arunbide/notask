import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import {
  FileText,
  CheckSquare,
  Plus,
  Users,
  Calendar,
  ArrowRight,
} from "lucide-react";
import { formatDate } from "@/lib/utils";
import { CreatePageButton } from "@/components/workspace/create-page-button";

export default async function WorkspacePage({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const { workspaceId } = await params;

  const workspace = await prisma.workspace.findFirst({
    where: {
      id: workspaceId,
      members: { some: { userId: session.user.id } },
    },
    include: {
      _count: { select: { members: true, pages: true, tasks: true } },
    },
  });

  if (!workspace) notFound();

  const [recentPages, taskStats] = await Promise.all([
    prisma.page.findMany({
      where: { workspaceId },
      orderBy: { updatedAt: "desc" },
      take: 8,
    }),
    prisma.task.groupBy({
      by: ["status"],
      where: { workspaceId },
      _count: true,
    }),
  ]);

  const statusLabels: Record<string, string> = {
    todo: "To Do",
    in_progress: "In Progress",
    in_review: "In Review",
    done: "Done",
  };
  const statusColors: Record<string, { backgroundColor: string; borderColor: string; color: string }> = {
    todo: { backgroundColor: "#94a3b820", borderColor: "#94a3b840", color: "#64748b" },
    in_progress: { backgroundColor: "#f59e0b20", borderColor: "#f59e0b40", color: "#d97706" },
    in_review: { backgroundColor: "#8b5cf620", borderColor: "#8b5cf640", color: "#8b5cf6" },
    done: { backgroundColor: "#10b98120", borderColor: "#10b98140", color: "#059669" },
  };

  return (
    <div className="max-w-4xl mx-auto px-6 py-10">
      {/* Workspace header */}
      <div className="mb-10">
        <div className="flex items-center gap-3 mb-3">
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl"
            style={{ backgroundColor: (workspace.color ?? "#6366f1") + "20" }}
          >
            {workspace.icon}
          </div>
          <div>
            <h1 className="text-3xl font-bold text-foreground">{workspace.name}</h1>
            {workspace.description && (
              <p className="text-muted-foreground text-sm mt-0.5">{workspace.description}</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <span className="flex items-center gap-1.5"><Users className="w-4 h-4" />{workspace._count.members} member{workspace._count.members !== 1 ? "s" : ""}</span>
          <span className="flex items-center gap-1.5"><FileText className="w-4 h-4" />{workspace._count.pages} pages</span>
          <span className="flex items-center gap-1.5"><CheckSquare className="w-4 h-4" />{workspace._count.tasks} tasks</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Task overview */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-foreground">Tasks Overview</h2>
            <Link href={`/workspace/${workspaceId}/tasks`} className="inline-flex items-center gap-1 text-xs text-primary hover:underline">
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {taskStats.length === 0 ? (
            <div className="border-2 border-dashed border-border rounded-xl p-6 text-center">
              <CheckSquare className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground mb-3">No tasks yet</p>
              <Link href={`/workspace/${workspaceId}/tasks`} className="inline-flex items-center gap-1 text-sm bg-primary text-primary-foreground px-4 py-2 rounded-lg hover:bg-primary/90">
                <Plus className="w-4 h-4" /> Create first task
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {["todo", "in_progress", "in_review", "done"].map((status) => {
                const stat = taskStats.find((s) => s.status === status);
                const count = stat?._count ?? 0;
                const total = taskStats.reduce((a, s) => a + s._count, 0);
                const pct = total > 0 ? Math.round((count / total) * 100) : 0;

                return (
                  <div key={status}>
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span
                        className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-xs font-medium"
                        style={statusColors[status]}
                      >
                        {statusLabels[status]}
                      </span>
                      <span className="text-muted-foreground text-xs">{count} tasks ({pct}%)</span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
              <Link
                href={`/workspace/${workspaceId}/tasks`}
                className="flex items-center justify-center gap-1.5 mt-3 py-2 border border-dashed border-border rounded-lg text-sm text-muted-foreground hover:text-foreground hover:border-border transition-colors"
              >
                <CheckSquare className="w-4 h-4" /> Open task board
              </Link>
            </div>
          )}
        </div>

        {/* Recent pages */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-foreground">Recent Pages</h2>
            <CreatePageButton
              workspaceId={workspaceId}
              className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
            >
              <Plus className="w-3 h-3" /> New page
            </CreatePageButton>
          </div>

          {recentPages.length === 0 ? (
            <div className="border-2 border-dashed border-border rounded-xl p-6 text-center">
              <FileText className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground mb-3">No pages yet</p>
              <CreatePageButton
                workspaceId={workspaceId}
                className="inline-flex items-center gap-1 text-sm bg-primary text-primary-foreground px-4 py-2 rounded-lg hover:bg-primary/90"
              >
                <Plus className="w-4 h-4" /> Create first page
              </CreatePageButton>
            </div>
          ) : (
            <div className="space-y-1.5">
              {recentPages.map((page) => (
                <Link
                  key={page.id}
                  href={`/workspace/${workspaceId}/page/${page.id}`}
                  className="flex items-center gap-2.5 p-2.5 rounded-lg hover:bg-accent transition-colors group"
                >
                  <span className="text-lg">{page.icon}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-foreground truncate">{page.title}</div>
                    <div className="text-xs text-muted-foreground flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {formatDate(page.updatedAt)}
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
