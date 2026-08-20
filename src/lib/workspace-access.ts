import { prisma } from "@/lib/prisma";

export async function hasWorkspaceAccess(workspaceId: string, userId: string) {
  const membership = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId } },
    select: { id: true },
  });

  return Boolean(membership);
}
