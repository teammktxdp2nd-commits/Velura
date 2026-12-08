import "server-only";
import { and, desc, eq, gte, lt, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import type { ResolvedRange } from "@/lib/admin/time";

export async function getStoreReport(range: ResolvedRange) {
  const e = schema.storeEvents;
  const o = schema.orders;
  const period = and(gte(e.createdAt, range.start), lt(e.createdAt, range.end));
  const sessions = db.$with("store_report_sessions").as(
    db.select({
      session: e.sessionId,
      day: sql<string>`to_char(timezone('Asia/Manila', min(${e.createdAt}) filter (where ${e.kind} = 'page_view')), 'YYYY-MM-DD')`.as("visit_day"),
      source: sql<string>`(array_agg(${e.source} order by ${e.createdAt}, ${e.id}) filter (where ${e.kind} = 'page_view'))[1]`.as("visit_source"),
      campaign: sql<string>`(array_agg(${e.campaign} order by ${e.createdAt}, ${e.id}) filter (where ${e.kind} = 'page_view'))[1]`.as("visit_campaign"),
      pageViews: sql<number>`(count(*) filter (where ${e.kind} = 'page_view'))::int`.as("page_views"),
      clicks: sql<number>`(count(*) filter (where ${e.kind} = 'cta_click'))::int`.as("cta_clicks"),
      product: sql<number>`max(case when ${e.kind} = 'page_view' and ${e.path} like '/products/%' then 1 else 0 end)::int`.as("viewed_product"),
      cart: sql<number>`max(case when ${e.kind} = 'add_to_cart' then 1 else 0 end)::int`.as("added_to_cart"),
      checkout: sql<number>`max(case when ${e.kind} = 'checkout_start' then 1 else 0 end)::int`.as("entered_checkout"),
      purchases: sql<number>`(count(*) filter (where ${e.kind} = 'purchase' and ${o.id} is not null))::int`.as("purchases"),
      delivered: sql<number>`(count(*) filter (where ${e.kind} = 'purchase' and ${o.status} = 'delivered'))::int`.as("delivered"),
      returned: sql<number>`(count(*) filter (where ${e.kind} = 'purchase' and ${o.status} = 'returned'))::int`.as("returned"),
    }).from(e).leftJoin(o, eq(e.orderId, o.id)).where(period).groupBy(e.sessionId)
      .having(sql`count(*) filter (where ${e.kind} = 'page_view') > 0`),
  );
  const totals = {
    visits: sql<number>`count(*)::int`,
    views: sql<number>`coalesce(sum(${sessions.pageViews}), 0)::int`,
    clicks: sql<number>`coalesce(sum(${sessions.clicks}), 0)::int`,
    clicked: sql<number>`(count(*) filter (where ${sessions.clicks} > 0))::int`,
    product: sql<number>`coalesce(sum(${sessions.product}), 0)::int`,
    cart: sql<number>`coalesce(sum(${sessions.cart}), 0)::int`,
    checkout: sql<number>`coalesce(sum(${sessions.checkout}), 0)::int`,
    converted: sql<number>`(count(*) filter (where ${sessions.purchases} > 0))::int`,
    purchases: sql<number>`coalesce(sum(${sessions.purchases}), 0)::int`,
    delivered: sql<number>`coalesce(sum(${sessions.delivered}), 0)::int`,
    returned: sql<number>`coalesce(sum(${sessions.returned}), 0)::int`,
  };
  const [[summary], days, sources, pages] = await Promise.all([
    db.with(sessions).select(totals).from(sessions),
    db.with(sessions).select({ day: sessions.day, visits: totals.visits, purchases: totals.purchases })
      .from(sessions).groupBy(sessions.day).orderBy(sessions.day),
    db.with(sessions).select({ source: sessions.source, campaign: sessions.campaign, visits: totals.visits,
      clicked: totals.clicked, purchases: totals.purchases, converted: totals.converted })
      .from(sessions).groupBy(sessions.source, sessions.campaign).orderBy(desc(totals.visits)).limit(20),
    db.select({ path: e.path, views: sql<number>`count(*)::int` }).from(e)
      .where(and(period, eq(e.kind, "page_view"))).groupBy(e.path).orderBy(sql`count(*) desc`).limit(8),
  ]);
  return { summary, days, sources, pages };
}

