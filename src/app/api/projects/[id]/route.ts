import { NextRequest, NextResponse } from "next/server";
import { getIronSession } from "iron-session";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { sessionOptions, SessionData } from "@/lib/session";

async function getSessionAndProject(projectId: string) {
  const session = await getIronSession<SessionData>(
    await cookies(),
    sessionOptions
  );

  if (!session.isLoggedIn) {
    return { error: "Unauthorized", status: 401 };
  }

  const project = await prisma.project.findFirst({
    where: {
      id: projectId,
      OR: [
        { ownerId: session.userId },
        { shares: { some: { userId: session.userId } } },
      ],
    },
    include: {
      owner: { select: { id: true, username: true } },
      whiteboards: {
        select: {
          id: true,
          name: true,
          createdAt: true,
          updatedAt: true,
        },
        orderBy: { updatedAt: "desc" },
      },
      shares: {
        include: {
          user: { select: { id: true, username: true } },
        },
      },
      _count: { select: { whiteboards: true, shares: true } },
    },
  });

  if (!project) {
    return { error: "Project not found", status: 404 };
  }

  return { session, project };
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const result = await getSessionAndProject(id);

    if ("error" in result) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: result.status }
      );
    }

    const { session, project } = result;

    return NextResponse.json({
      success: true,
      data: {
        ...project,
        isOwner: project.ownerId === session.userId,
        sharedUsers: project.shares.map((share) => ({
          id: share.id,
          userId: share.user.id,
          username: share.user.username,
          sharedAt: share.createdAt,
        })),
      },
    });
  } catch (error) {
    console.error("Get project error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch project" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getIronSession<SessionData>(
      await cookies(),
      sessionOptions
    );

    if (!session.isLoggedIn) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const project = await prisma.project.findFirst({
      where: { id, ownerId: session.userId },
    });

    if (!project) {
      return NextResponse.json(
        { success: false, error: "Project not found or you are not the owner" },
        { status: 404 }
      );
    }

    const body = await request.json();
    const { name, description } = body;

    if (name !== undefined && (typeof name !== "string" || name.trim().length === 0)) {
      return NextResponse.json(
        { success: false, error: "Project name cannot be empty" },
        { status: 400 }
      );
    }

    const updated = await prisma.project.update({
      where: { id },
      data: {
        ...(name !== undefined && { name: name.trim() }),
        ...(description !== undefined && { description: description?.trim() || null }),
      },
      include: {
        owner: { select: { id: true, username: true } },
        _count: { select: { whiteboards: true, shares: true } },
      },
    });

    return NextResponse.json({
      success: true,
      data: { ...updated, isOwner: true },
    });
  } catch (error) {
    console.error("Update project error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to update project" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getIronSession<SessionData>(
      await cookies(),
      sessionOptions
    );

    if (!session.isLoggedIn) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const project = await prisma.project.findFirst({
      where: { id, ownerId: session.userId },
    });

    if (!project) {
      return NextResponse.json(
        { success: false, error: "Project not found or you are not the owner" },
        { status: 404 }
      );
    }

    await prisma.project.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete project error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to delete project" },
      { status: 500 }
    );
  }
}
