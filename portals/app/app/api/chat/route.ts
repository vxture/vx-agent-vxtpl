import { getChatContext, postChatTurn } from "../../chat/http";

export const dynamic = "force-dynamic";

export const GET = getChatContext;

export function POST(request: Request) {
  return postChatTurn(request);
}
