import { NextResponse } from "next/server";
import { isCallerError, resolveGameEntitledCaller } from "../../game/api-caller";
import { readGameContext } from "../../game/read-context";

export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  const caller = await resolveGameEntitledCaller();
  if (isCallerError(caller)) return NextResponse.json({ error: caller.error }, { status: caller.status });
  return NextResponse.json(await readGameContext(caller));
}
