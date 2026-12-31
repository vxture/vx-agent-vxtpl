import { getChatContext, postChatTurn } from "../../chat/http";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return getChatContext(request);
}

export function POST(request: Request) {
  return postChatTurn(request);
}
