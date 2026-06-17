import { NextRequest, NextResponse } from "next/server";

import { jsonError } from "@/lib/api";
import { bookClassWithPass } from "@/lib/booking";
import { getOrCreateDemoStudent } from "@/lib/students";

export async function POST(request: NextRequest) {
  try {
    const { classSessionId } = (await request.json()) as {
      classSessionId?: string;
    };

    if (!classSessionId) {
      return NextResponse.json(
        { error: "classSessionId is required." },
        { status: 400 },
      );
    }

    const student = await getOrCreateDemoStudent();
    const booking = await bookClassWithPass(student.id, classSessionId);

    return NextResponse.json({ booking });
  } catch (error) {
    return jsonError(error);
  }
}
