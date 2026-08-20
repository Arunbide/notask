import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { DashboardClient } from "@/components/dashboard/dashboard-client";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const [workspaces, recentPages, recentTasks] = await Promise.all([
    prisma.workspace.findMany({
      where: { members: { some: { userId: session.user.id } } },
      include: {
        _count: { select: { pages: true, tasks: true } },
      },
      orderBy: { updatedAt: "desc" },
      take: 6,
    }),
    prisma.page.findMany({
      where: {
        workspace: { members: { some: { userId: session.user.id } } },
      },
      orderBy: { updatedAt: "desc" },
      take: 5,
      include: { workspace: { select: { name: true, icon: true } } },
    }),
    prisma.task.findMany({
      where: {
        workspace: { members: { some: { userId: session.user.id } } },
        status: { not: "done" },
      },
      orderBy: [{ priority: "desc" }, { dueDate: "asc" }],
      take: 5,
      include: { workspace: { select: { name: true } } },
    }),
  ]);

  const firstName = session.user.name?.split(" ")[0] ?? "there";

  return (
    <DashboardClient
      firstName={firstName}
      workspaces={workspaces.map((w) => ({ ...w, icon: w.icon ?? "📁", color: w.color ?? "#e2e8f0" }))}
      recentPages={recentPages.map((p) => ({
        ...p,
        icon: p.icon ?? "📄",
        workspace: { name: p.workspace.name, icon: p.workspace.icon ?? "📁" },
      }))}
      recentTasks={recentTasks}
    />
  );
}
