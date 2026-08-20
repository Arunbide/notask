import { auth } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { TasksClient } from "@/components/tasks/tasks-client";

export default async function TasksPage({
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
  });

  if (!workspace) notFound();

  const members = await prisma.workspaceMember.findMany({
    where: { workspaceId },
    include: { user: { select: { id: true, name: true, image: true } } },
  });

  return (
    <TasksClient
      workspaceId={workspaceId}
      workspaceName={workspace.name}
      members={members.map((m) => m.user)}
      currentUserId={session.user.id}
    />
  );
}
