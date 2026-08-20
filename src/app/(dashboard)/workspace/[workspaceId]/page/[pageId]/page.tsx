import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect, notFound } from "next/navigation";
import { PageEditorClient } from "@/components/editor/page-editor-client";

export default async function PageEditorPage({
  params,
}: {
  params: Promise<{ workspaceId: string; pageId: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const { workspaceId, pageId } = await params;

  const page = await prisma.page.findFirst({
    where: {
      id: pageId,
      workspaceId,
      workspace: { members: { some: { userId: session.user.id } } },
    },
    include: {
      author: { select: { id: true, name: true, image: true } },
    },
  });

  if (!page) notFound();

  return (
    <PageEditorClient
      page={{
        id: page.id,
        title: page.title,
        content: page.content,
        icon: page.icon,
        coverImage: page.coverImage,
        isFavorite: page.isFavorite,
        workspaceId: page.workspaceId,
        authorId: page.authorId,
        isPublic: page.isPublic,
        parentId: page.parentId,
        createdAt: page.createdAt.toISOString(),
        updatedAt: page.updatedAt.toISOString(),
        author: page.author,
      }}
    />
  );
}
