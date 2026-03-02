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
      where: { id: projectId, ownerId: session.userId },
    });

    if (!project) {
      return NextResponse.json(
        { success: false, error: "Project not found or you are not the owner" },
        { status: 404 }
      );
    }

    const body = await request.json();
    const { username } = body;

    if (!username || typeof username !== "string") {
      return NextResponse.json(
        { success: false, error: "Username is required" },
        { status: 400 }
      );
    }

    const trimmedUsername = username.trim().toLowerCase();

    if (trimmedUsername === session.username) {
      return NextResponse.json(
        { success: false, error: "You cannot share a project with yourself" },
        { status: 400 }
      );
    }

    const targetUser = await prisma.user.findUnique({
      where: { username: trimmedUsername },
    });

    if (!targetUser) {
      return NextResponse.json(
        { success: false, error: "User not found. They need to log in first." },
        { status: 404 }
      );
    }

    const existingShare = await prisma.projectShare.findUnique({
      where: {
        projectId_userId: {
          projectId,
          userId: targetUser.id,
        },
      },
    });

    if (existingShare) {
      return NextResponse.json(
        { success: false, error: "Project is already shared with this user" },
        { status: 409 }
      );
    }

    const share = await prisma.projectShare.create({
      data: {
        projectId,
        userId: targetUser.id,
      },
      include: {
        user: { select: { id: true, username: true } },
      },
    });

    return NextResponse.json(
      {
        success: true,
        data: {
          id: share.id,
          userId: share.user.id,
          username: share.user.username,
          sharedAt: share.createdAt,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Share project error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to share project" },
      { status: 500 }
    );
  }
}

export async function DELETE(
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
      where: { id: projectId, ownerId: session.userId },
    });

    if (!project) {
      return NextResponse.json(
        { success: false, error: "Project not found or you are not the owner" },
        { status: 404 }
      );
    }

    const { searchParams } = new URL(request.url);
    const shareId = searchParams.get("shareId");

    if (!shareId) {
      return NextResponse.json(
        { success: false, error: "Share ID is required" },
        { status: 400 }
      );
    }

    const share = await prisma.projectShare.findFirst({
      where: { id: shareId, projectId },
    });

    if (!share) {
      return NextResponse.json(
        { success: false, error: "Share not found" },
        { status: 404 }
      );
    }

    await prisma.projectShare.delete({ where: { id: shareId } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Remove share error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to remove share" },
      { status: 500 }
    );
  }
}
