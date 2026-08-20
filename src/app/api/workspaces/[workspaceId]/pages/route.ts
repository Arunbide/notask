import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasWorkspaceAccess } from "@/lib/workspace-access";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ workspaceId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { workspaceId } = await params;
    if (!(await hasWorkspaceAccess(workspaceId, session.user.id))) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const pages = await prisma.page.findMany({
      where: { workspaceId },
      include: { author: { select: { id: true, name: true, image: true } } },
      orderBy: { updatedAt: "desc" },
    });

    return NextResponse.json(pages);
  } catch {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ workspaceId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { workspaceId } = await params;
    if (!(await hasWorkspaceAccess(workspaceId, session.user.id))) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { title, parentId, icon } = await req.json();

    if (parentId) {
      const parentPage = await prisma.page.findFirst({
        where: { id: parentId, workspaceId },
        select: { id: true },
      });
      if (!parentPage) {
        return NextResponse.json(
          { error: "Parent page does not belong to this workspace" },
          { status: 400 }
        );
      }
    }

    const page = await prisma.page.create({
      data: {
        title: typeof title === "string" && title.trim() ? title.trim() : "Untitled",
        icon: icon || "📄",
        parentId: parentId || null,
        workspaceId,
        authorId: session.user.id,
      },
      include: { author: { select: { id: true, name: true, image: true } } },
    });

    return NextResponse.json(page, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
