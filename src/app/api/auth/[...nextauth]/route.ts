import { handlers } from "@/lib/auth";
import type { NextRequest } from "next/server";

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unknown error";
}

export const GET = async (req: NextRequest) => {
  try {
    return await handlers.GET(req);
  } catch (err: unknown) {
    console.error("NextAuth GET error:", err);
    return new Response(
      JSON.stringify({
        error: "Internal Server Error",
        message: getErrorMessage(err),
      }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
};

export const POST = async (req: NextRequest) => {
  try {
    return await handlers.POST(req);
  } catch (err: unknown) {
    console.error("NextAuth POST error:", err);
    return new Response(
      JSON.stringify({
        error: "Internal Server Error",
        message: getErrorMessage(err),
      }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
};
