import { NextResponse } from "next/server";
import { detectAi } from "@/lib/detector";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const text = typeof body.text === "string" ? body.text : "";

    if (!text.trim()) {
      return NextResponse.json(
        { error: "Please provide text to analyze." },
        { status: 400 }
      );
    }

    if (text.length > 50000) {
      return NextResponse.json(
        { error: "Text is too long. Max 50,000 characters." },
        { status: 400 }
      );
    }

    const result = detectAi(text);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Failed to analyze text." },
      { status: 500 }
    );
  }
}
