import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasWorkspaceAccess } from "@/lib/workspace-access";

export async function POST(
  req: NextRequest,
  {
    params,
  }: { params: Promise<{ workspaceId: string; taskId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { workspaceId, taskId } = await params;
    const { content } = await req.json();

    if (!(await hasWorkspaceAccess(workspaceId, session.user.id))) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (!content?.trim()) {
      return NextResponse.json(
        { error: "Content is required" },
        { status: 400 }
      );
    }

    // Verify task belongs to workspace
    const task = await prisma.task.findFirst({ where: { id: taskId, workspaceId } });
    if (!task) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const comment = await prisma.comment.create({
      data: { content: content.trim(), taskId, authorId: session.user.id },
      include: { author: { select: { id: true, name: true, image: true } } },
    });

    return NextResponse.json(comment, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
