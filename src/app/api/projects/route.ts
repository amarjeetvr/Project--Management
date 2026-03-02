import { NextRequest, NextResponse } from "next/server";
import { getIronSession } from "iron-session";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { sessionOptions, SessionData } from "@/lib/session";

export async function GET() {
  try {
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

    const projects = await prisma.project.findMany({
      where: {
        OR: [
          { ownerId: session.userId },
          { shares: { some: { userId: session.userId } } },
        ],
      },
      include: {
        owner: { select: { id: true, username: true } },
        _count: { select: { whiteboards: true, shares: true } },
      },
      orderBy: { updatedAt: "desc" },
    });

    const projectsWithOwnerFlag = projects.map((project) => ({
      ...project,
      isOwner: project.ownerId === session.userId,
    }));

    return NextResponse.json({ success: true, data: projectsWithOwnerFlag });
  } catch (error) {
    console.error("Get projects error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch projects" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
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

    const body = await request.json();
    const { name, description } = body;

    if (!name || typeof name !== "string" || name.trim().length === 0) {
      return NextResponse.json(
        { success: false, error: "Project name is required" },
        { status: 400 }
      );
    }

    if (name.trim().length > 100) {
      return NextResponse.json(
        { success: false, error: "Project name must be under 100 characters" },
        { status: 400 }
      );
    }

    const project = await prisma.project.create({
      data: {
        name: name.trim(),
        description: description?.trim() || null,
        ownerId: session.userId,
      },
      include: {
        owner: { select: { id: true, username: true } },
        _count: { select: { whiteboards: true, shares: true } },
      },
    });

    return NextResponse.json(
      { success: true, data: { ...project, isOwner: true } },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create project error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create project" },
      { status: 500 }
    );
  }
}
