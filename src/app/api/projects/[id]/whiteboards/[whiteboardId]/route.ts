import { NextRequest, NextResponse } from "next/server";
import { getIronSession } from "iron-session";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { sessionOptions, SessionData } from "@/lib/session";

async function verifyAccess(projectId: string, userId: string) {
  const project = await prisma.project.findFirst({
    where: {
      id: projectId,
      OR: [
        { ownerId: userId },
        { shares: { some: { userId } } },
      ],
    },
  });
  return !!project;
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; whiteboardId: string }> }
) {
  try {
    const { id: projectId, whiteboardId } = await params;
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

    const hasAccess = await verifyAccess(projectId, session.userId);
    if (!hasAccess) {
      return NextResponse.json(
        { success: false, error: "Project not found" },
        { status: 404 }
      );
    }

    const whiteboard = await prisma.whiteboard.findFirst({
      where: { id: whiteboardId, projectId },
    });

    if (!whiteboard) {
      return NextResponse.json(
        { success: false, error: "Whiteboard not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: whiteboard });
  } catch (error) {
    console.error("Get whiteboard error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch whiteboard" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; whiteboardId: string }> }
) {
  try {
    const { id: projectId, whiteboardId } = await params;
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

    const hasAccess = await verifyAccess(projectId, session.userId);
    if (!hasAccess) {
      return NextResponse.json(
        { success: false, error: "Project not found" },
        { status: 404 }
      );
    }

    const whiteboard = await prisma.whiteboard.findFirst({
      where: { id: whiteboardId, projectId },
    });

    if (!whiteboard) {
      return NextResponse.json(
        { success: false, error: "Whiteboard not found" },
        { status: 404 }
      );
    }

    const body = await request.json();
    const { name, state } = body;

    const updateData: Record<string, unknown> = {};
    if (name !== undefined) {
      if (typeof name !== "string" || name.trim().length === 0) {
        return NextResponse.json(
          { success: false, error: "Whiteboard name cannot be empty" },
          { status: 400 }
        );
      }
      updateData.name = name.trim();
    }
    if (state !== undefined) {
      updateData.state = state;
    }

    const updated = await prisma.whiteboard.update({
      where: { id: whiteboardId },
      data: updateData,
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("Update whiteboard error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to update whiteboard" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; whiteboardId: string }> }
) {
  try {
    const { id: projectId, whiteboardId } = await params;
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

    const hasAccess = await verifyAccess(projectId, session.userId);
    if (!hasAccess) {
      return NextResponse.json(
        { success: false, error: "Project not found" },
        { status: 404 }
      );
    }

    const whiteboard = await prisma.whiteboard.findFirst({
      where: { id: whiteboardId, projectId },
    });

    if (!whiteboard) {
      return NextResponse.json(
        { success: false, error: "Whiteboard not found" },
        { status: 404 }
      );
    }

    await prisma.whiteboard.delete({ where: { id: whiteboardId } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete whiteboard error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to delete whiteboard" },
      { status: 500 }
    );
  }
}
