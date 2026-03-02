import { NextRequest, NextResponse } from "next/server";
import { getIronSession } from "iron-session";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { sessionOptions, SessionData } from "@/lib/session";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: projectId } = await params;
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
      where: {
        id: projectId,
        OR: [
          { ownerId: session.userId },
          { shares: { some: { userId: session.userId } } },
        ],
      },
    });

    if (!project) {
      return NextResponse.json(
        { success: false, error: "Project not found" },
        { status: 404 }
      );
    }

    const body = await request.json();
    const { name } = body;

    if (!name || typeof name !== "string" || name.trim().length === 0) {
      return NextResponse.json(
        { success: false, error: "Whiteboard name is required" },
        { status: 400 }
      );
    }

    if (name.trim().length > 100) {
      return NextResponse.json(
        { success: false, error: "Whiteboard name must be under 100 characters" },
        { status: 400 }
      );
    }

    const whiteboard = await prisma.whiteboard.create({
      data: {
        name: name.trim(),
        projectId,
        state: {},
      },
    });

    return NextResponse.json(
      { success: true, data: whiteboard },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create whiteboard error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create whiteboard" },
      { status: 500 }
    );
  }
}
