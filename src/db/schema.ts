import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/** Text in both store languages. */
export type I18nText = { en: string; tl: string };

export type SizeRow = { size: string; weight?: string; bust?: string; note?: string };

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  /** admin | sale | warehouse | cs */
  role: text("role").notNull().default("sale"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: jsonb("name").$type<I18nText>().notNull(),
  image: text("image"),
  sort: integer("sort").notNull().default(0),
  active: boolean("active").notNull().default(true),
});

export const products = pgTable(
  "products",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    /** Product code, e.g. AL62. Matches custom_id in Pancake POS. */
    code: text("code").notNull().unique(),
    posProductId: text("pos_product_id"),
    categoryId: integer("category_id").references(() => categories.id, { onDelete: "set null" }),
    name: jsonb("name").$type<I18nText>().notNull(),
    shortDesc: jsonb("short_desc").$type<I18nText>().notNull().default({ en: "", tl: "" }),
    description: jsonb("description").$type<I18nText>().notNull().default({ en: "", tl: "" }),
    /** Bullet selling points, one per line in each language. */
    highlights: jsonb("highlights").$type<I18nText>().notNull().default({ en: "", tl: "" }),
    material: text("material").notNull().default(""),
    /** Base price for 1 piece, in PHP. */
    price: integer("price").notNull().default(0),
    /** Struck-through original price for 1 piece (0 = none). */
    comparePrice: integer("compare_price").notNull().default(0),
    images: jsonb("images").$type<string[]>().notNull().default([]),
    sizeChart: jsonb("size_chart").$type<SizeRow[]>().notNull().default([]),
    tags: jsonb("tags").$type<string[]>().notNull().default([]),
    active: boolean("active").notNull().default(true),
    featured: boolean("featured").notNull().default(false),
    isNew: boolean("is_new").notNull().default(false),
    /** Display "sold" count = this base number + real sold units. */
    soldBase: integer("sold_base").notNull().default(0),
    sort: integer("sort").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("products_category_idx").on(t.categoryId)],
);

/** Malaysia display catalog. Prices are stored in sen. */
export const malaysiaProducts = pgTable("malaysia_products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  image: text("image").notNull().default(""),
  priceSen: integer("price_sen").notNull(),
  active: boolean("active").notNull().default(true),
});

export const colors = pgTable("colors", {
  id: serial("id").primaryKey(),
  /** Key as used in POS, e.g. BLACK */
  key: text("key").notNull().unique(),
  name: jsonb("name").$type<I18nText>().notNull(),
  hex: text("hex").notNull().default("#cccccc"),
  sort: integer("sort").notNull().default(0),
});

export const variants = pgTable(
  "variants",
  {
    id: serial("id").primaryKey(),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    sku: text("sku").notNull(),
    posVariationId: text("pos_variation_id"),
    /** Color key (see colors table) */
    color: text("color").notNull(),
    size: text("size").notNull(),
    stock: integer("stock").notNull().default(0),
    image: text("image"),
    active: boolean("active").notNull().default(true),
    sort: integer("sort").notNull().default(0),
  },
  (t) => [
    index("variants_product_idx").on(t.productId),
    uniqueIndex("variants_product_color_size").on(t.productId, t.color, t.size),
  ],
);

/** Combo / bundle offers for a product: buy N pieces for a set price. */
export const offers = pgTable("offers", {
  id: serial("id").primaryKey(),
  productId: integer("product_id")
    .notNull()
    .references(() => products.id, { onDelete: "cascade" }),
  qty: integer("qty").notNull(),
  price: integer("price").notNull(),
  comparePrice: integer("compare_price").notNull().default(0),
  freeShipping: boolean("free_shipping").notNull().default(false),
  label: jsonb("label").$type<I18nText>().notNull().default({ en: "", tl: "" }),
  gift: jsonb("gift").$type<I18nText>().notNull().default({ en: "", tl: "" }),
  highlight: boolean("highlight").notNull().default(false),
  active: boolean("active").notNull().default(true),
  sort: integer("sort").notNull().default(0),
});

export const coupons = pgTable("coupons", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  /** percent | fixed | freeship */
  type: text("type").notNull().default("percent"),
  value: integer("value").notNull().default(0),
  minSubtotal: integer("min_subtotal").notNull().default(0),
  maxDiscount: integer("max_discount").notNull().default(0),
  usageLimit: integer("usage_limit").notNull().default(0),
  used: integer("used").notNull().default(0),
  startsAt: timestamp("starts_at", { withTimezone: true }),
  endsAt: timestamp("ends_at", { withTimezone: true }),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const customers = pgTable("customers", {
  id: serial("id").primaryKey(),
  phone: text("phone").notNull().unique(),
  name: text("name").notNull(),
  email: text("email"),
  province: text("province"),
  city: text("city"),
  barangay: text("barangay"),
  address: text("address"),
  tags: jsonb("tags").$type<string[]>().notNull().default([]),
  note: text("note").notNull().default(""),
  blacklisted: boolean("blacklisted").notNull().default(false),
  marketingOptIn: boolean("marketing_opt_in").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Order status flow:
 * draft (abandoned checkout) → new → no_answer → confirmed → packed → shipped → delivered | returned
 * new/no_answer/confirmed → cancelled
 */
export const ORDER_STATUSES = [
  "draft",
  "new",
  "no_answer",
  "confirmed",
  "packed",
  "shipped",
  "delivered",
  "returned",
  "cancelled",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const orders = pgTable(
  "orders",
  {
    id: serial("id").primaryKey(),
    code: text("code").notNull().unique(),
    customerId: integer("customer_id").references(() => customers.id, { onDelete: "set null" }),
    status: text("status").$type<OrderStatus>().notNull().default("new"),
    name: text("name").notNull(),
    phone: text("phone").notNull(),
    email: text("email"),
    province: text("province").notNull().default(""),
    city: text("city").notNull().default(""),
    barangay: text("barangay").notNull().default(""),
    address: text("address").notNull().default(""),
    customerNote: text("customer_note").notNull().default(""),
    subtotal: integer("subtotal").notNull().default(0),
    discount: integer("discount").notNull().default(0),
    shippingFee: integer("shipping_fee").notNull().default(0),
    total: integer("total").notNull().default(0),
    /** cod | gcash | bank */
    paymentMethod: text("payment_method").notNull().default("cod"),
    paid: boolean("paid").notNull().default(false),
    couponCode: text("coupon_code"),
    discreetPackaging: boolean("discreet_packaging").notNull().default(false),
    lang: text("lang").notNull().default("en"),
    assignedTo: integer("assigned_to").references(() => users.id, { onDelete: "set null" }),
    callAttempts: integer("call_attempts").notNull().default(0),
    saleNote: text("sale_note").notNull().default(""),
    cancelReason: text("cancel_reason").notNull().default(""),
    carrier: text("carrier").notNull().default(""),
    trackingCode: text("tracking_code").notNull().default(""),
    flags: jsonb("flags").$type<string[]>().notNull().default([]),
    utmSource: text("utm_source").notNull().default(""),
    utmMedium: text("utm_medium").notNull().default(""),
    utmCampaign: text("utm_campaign").notNull().default(""),
    referrer: text("referrer").notNull().default(""),
    ip: text("ip").notNull().default(""),
    posOrderId: text("pos_order_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
    shippedAt: timestamp("shipped_at", { withTimezone: true }),
    deliveredAt: timestamp("delivered_at", { withTimezone: true }),
    returnedAt: timestamp("returned_at", { withTimezone: true }),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
  },
  (t) => [
    index("orders_status_idx").on(t.status),
    index("orders_phone_idx").on(t.phone),
    index("orders_created_idx").on(t.createdAt),
  ],
);

export const orderItems = pgTable(
  "order_items",
  {
    id: serial("id").primaryKey(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: integer("product_id").references(() => products.id, { onDelete: "set null" }),
    variantId: integer("variant_id").references(() => variants.id, { onDelete: "set null" }),
    productName: text("product_name").notNull(),
    productCode: text("product_code").notNull().default(""),
    sku: text("sku").notNull().default(""),
    color: text("color").notNull().default(""),
    size: text("size").notNull().default(""),
    qty: integer("qty").notNull().default(1),
    /** Price allocated per unit after bundle pricing. */
    unitPrice: integer("unit_price").notNull().default(0),
    /** Label of the bundle this line belongs to, e.g. "Buy 3 – ₱1,390". */
    bundle: text("bundle").notNull().default(""),
    gift: text("gift").notNull().default(""),
  },
  (t) => [index("order_items_order_idx").on(t.orderId)],
);

export const orderLogs = pgTable(
  "order_logs",
  {
    id: serial("id").primaryKey(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
    userName: text("user_name").notNull().default("System"),
    action: text("action").notNull(),
    note: text("note").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("order_logs_order_idx").on(t.orderId)],
);

export const reviews = pgTable("reviews", {
  id: serial("id").primaryKey(),
  productId: integer("product_id")
    .notNull()
    .references(() => products.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  phone: text("phone"),
  rating: integer("rating").notNull().default(5),
  content: text("content").notNull().default(""),
  images: jsonb("images").$type<string[]>().notNull().default([]),
  variantInfo: text("variant_info").notNull().default(""),
  approved: boolean("approved").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type User = typeof users.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Variant = typeof variants.$inferSelect;
export type Offer = typeof offers.$inferSelect;
export type Color = typeof colors.$inferSelect;
export type Coupon = typeof coupons.$inferSelect;
export type Customer = typeof customers.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type OrderLog = typeof orderLogs.$inferSelect;
export type Review = typeof reviews.$inferSelect;

export const storeEvents = pgTable("store_events", {
  id: text("id").primaryKey(),
  sessionId: text("session_id").notNull(),
  kind: text("kind").notNull(),
  path: text("path").notNull(),
  target: text("target").notNull().default(""),
  source: text("source").notNull().default("Direct"),
  medium: text("medium").notNull().default(""),
  campaign: text("campaign").notNull().default(""),
  device: text("device").notNull().default(""),
  orderId: integer("order_id").references(() => orders.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("store_events_date_idx").on(t.createdAt),
  index("store_events_session_idx").on(t.sessionId, t.createdAt),
]);
