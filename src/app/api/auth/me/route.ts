import { NextResponse } from "next/server";
import { getIronSession } from "iron-session";
import { cookies } from "next/headers";
import { sessionOptions, SessionData } from "@/lib/session";

export async function GET() {
  try {
    const session = await getIronSession<SessionData>(
      await cookies(),
      sessionOptions
    );

    if (!session.isLoggedIn) {
      return NextResponse.json({
        success: true,
        data: { isLoggedIn: false },
      });
    }

    return NextResponse.json({
      success: true,
      data: {
        isLoggedIn: true,
        userId: session.userId,
        username: session.username,
      },
    });
  } catch (error) {
    console.error("Session check error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to check session" },
      { status: 500 }
    );
  }
}
