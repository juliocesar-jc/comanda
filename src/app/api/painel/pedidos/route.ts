import { currentTenant } from "@/server/auth";
import { listBoardOrders } from "@/server/queries";

export async function GET() {
  const shop = await currentTenant();
  if (!shop) return Response.json({ error: "Entre na sua conta" }, { status: 401 });
  return Response.json(await listBoardOrders(shop.id), { headers: { "cache-control": "private, no-store" } });
}
