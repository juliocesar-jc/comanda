import { getOrderByToken } from "@/server/queries";

export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const order = await getOrderByToken((await params).token);
  if (!order) return Response.json({ error: "Pedido não encontrado" }, { status: 404 });
  return Response.json(
    { status: order.status, updatedAt: order.updatedAt },
    { headers: { "cache-control": "private, no-store" } },
  );
}
