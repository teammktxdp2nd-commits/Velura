import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { VISIT_ID } from "./types";

export async function recordStorePurchase(sessionId: string | undefined, orderId: number) {
  if (!sessionId || !VISIT_ID.test(sessionId)) return;
  const [visit] = await db.select({
    source: schema.storeEvents.source, medium: schema.storeEvents.medium,
    campaign: schema.storeEvents.campaign, device: schema.storeEvents.device,
  }).from(schema.storeEvents)
    .where(and(eq(schema.storeEvents.sessionId, sessionId), eq(schema.storeEvents.kind, "page_view")))
    .orderBy(desc(schema.storeEvents.createdAt))
    .limit(1);

  await db.insert(schema.storeEvents).values({
    id: `order:${orderId}`, sessionId, orderId, kind: "purchase", path: "/checkout",
    source: visit?.source ?? "Direct", medium: visit?.medium ?? "", campaign: visit?.campaign ?? "",
    device: visit?.device ?? "",
  }).onConflictDoNothing();
}

