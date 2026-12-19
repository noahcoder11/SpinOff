import { NextResponse } from "next/server";
import { z } from "zod";
import { importSingleKaProgramById } from "@/lib/ka-api";

export const maxDuration = 30;

const schema = z.object({
  inputs: z.array(z.string().min(1)).min(1).max(10),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Provide 1 to 10 Khan Academy program URLs or IDs." },
        { status: 400 }
      );
    }

    const results: Array<{
      input: string;
      ok: boolean;
      program?: {
        id: string;
        kaId: string | null;
        title: string;
        environment: string;
        author: { username: string; displayName: string };
      };
      error?: string;
    }> = [];

    for (const raw of parsed.data.inputs) {
      try {
        const prog = await importSingleKaProgramById(raw);
        results.push({
          input: raw,
          ok: true,
          program: {
            id: prog.id,
            kaId: prog.kaId,
            title: prog.title,
            environment: prog.environment,
            author: prog.author,
          },
        });
      } catch (err) {
        results.push({
          input: raw,
          ok: false,
          error: err instanceof Error ? err.message : "Import failed",
        });
      }
    }

    return NextResponse.json({ results });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to import" },
      { status: 500 }
    );
  }
}
