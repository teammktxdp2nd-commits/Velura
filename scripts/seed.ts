/* First-time data: admin account, categories, products from POS, bundle offers and copy.
   Safe to run again: it only fills in what is missing. Run: npm run db:seed */
import { and, eq, isNull } from "drizzle-orm";
import { db, schema } from "../src/db";
import { hashPassword } from "../src/lib/password";
import { syncProductFromPos } from "../src/lib/pos";

const t = (en: string, tl: string) => ({ en, tl });

const PRODUCT_COPY: Record<
  string,
  {
    slug: string;
    name: { en: string; tl: string };
    shortDesc: { en: string; tl: string };
    description: { en: string; tl: string };
    highlights: { en: string; tl: string };
    material: string;
    comparePrice: number;
    price: number;
    sizeChart: { size: string; weight: string }[];
    offers: { qty: number; price: number; comparePrice: number; freeShipping: boolean; gift: { en: string; tl: string }; highlight?: boolean }[];
    featured?: boolean;
    isNew?: boolean;
  }
> = {
  AL62: {
    slug: "velura-velvet-aura-double-lift-bra",
    name: t("Velura Velvet Aura Double-Lift Bra", "Velura Velvet Aura Double-Lift Bra"),
    shortDesc: t(
      "Wire-free French lace shaping bra with double lift and full coverage.",
      "Wire-free na French lace shaping bra na may double lift at full coverage.",
    ),
    description: t(
      "A wire-free shaping bra in soft French lace that lifts and gathers from every side. Full coverage keeps you smooth under any outfit, while the breathable fabric keeps you comfortable from morning to night.",
      "Wire-free na shaping bra sa malambot na French lace na nag-aangat at nag-iipon mula sa bawat gilid. Dahil full coverage, makinis ka sa kahit anong suot, at presko ang tela mula umaga hanggang gabi.",
    ),
    highlights: t(
      "Double lift that supports the upper bust\nNo slipping, no visible straps\nSmooth back with no bulges\nWire-free and gentle on the skin\nBreathable with over 1,000 air holes",
      "Double lift na sumusuporta sa itaas ng dibdib\nHindi dumudulas, walang kitang strap\nMakinis na likod, walang umbok\nWire-free at banayad sa balat\nPresko, may mahigit 1,000 butas para sa hangin",
    ),
    material: "French lace, spandex",
    price: 700,
    comparePrice: 1400,
    sizeChart: [
      { size: "L", weight: "45–55 kg" },
      { size: "XL", weight: "56–65 kg" },
      { size: "2XL", weight: "66–75 kg" },
      { size: "3XL", weight: "76–90 kg" },
    ],
    offers: [
      { qty: 2, price: 1090, comparePrice: 2180, freeShipping: true, gift: t("2 FREE premium panties", "2 LIBRENG premium panty") },
      { qty: 3, price: 1390, comparePrice: 4600, freeShipping: true, gift: t("3 FREE premium panties", "3 LIBRENG premium panty"), highlight: true },
    ],
    featured: true,
    isNew: true,
  },
  AL23: {
    slug: "velura-lift-and-shape-bra",
    name: t("Velura Lift & Shape Bra", "Velura Lift & Shape Bra"),
    shortDesc: t(
      "Seamless lift bra with lace back, fixed cups and double straps.",
      "Seamless na lift bra na may lace sa likod, fixed cups at double strap.",
    ),
    description: t(
      "A seamless everyday bra that lifts and shapes. Fixed cups hold their form, the lace back stays smooth and pretty, and double shoulder straps give steady support all day.",
      "Seamless na pang-araw-araw na bra na nag-aangat at humuhubog. Hindi nagbabago ang hugis ng fixed cups, makinis at maganda ang lace sa likod, at matatag ang suporta ng double strap buong araw.",
    ),
    highlights: t(
      "Lifts and supports the upper bust\nDouble shoulder straps for strong support\nLace back stays smooth, no bulges\nHigh stretch, no pressure or underarm irritation\nBreathable all day",
      "Nag-aangat at sumusuporta sa itaas ng dibdib\nDouble strap para sa matibay na suporta\nMakinis ang lace sa likod, walang umbok\nMataas ang stretch, walang ipit o kati sa kili-kili\nPresko buong araw",
    ),
    material: "Nylon, spandex, lace",
    price: 700,
    comparePrice: 1400,
    sizeChart: [
      { size: "L", weight: "45–60 kg" },
      { size: "XL", weight: "60–70 kg" },
      { size: "2XL", weight: "70–80 kg" },
      { size: "3XL", weight: "80–90 kg" },
    ],
    offers: [
      { qty: 2, price: 1290, comparePrice: 2580, freeShipping: true, gift: t("2 FREE premium panties", "2 LIBRENG premium panty") },
      { qty: 3, price: 1590, comparePrice: 5300, freeShipping: true, gift: t("3 FREE panties", "3 LIBRENG panty"), highlight: true },
    ],
    featured: true,
  },
};

async function main() {
  // 1. Admin account
  const [admin] = await db.select().from(schema.users).where(eq(schema.users.username, "admin")).limit(1);
  if (!admin) {
    const pw = process.env.ADMIN_INITIAL_PASSWORD || "velura123";
    await db.insert(schema.users).values({ name: "Admin", username: "admin", passwordHash: hashPassword(pw), role: "admin" });
    console.log(`✓ Created admin account: admin / ${pw}  (change it after first login)`);
  }

  // 2. Categories
  const cats = [
    { slug: "bras", name: t("Bras", "Bra"), sort: 1, image: "/banners/cat-bras.jpg" },
    { slug: "panties", name: t("Panties", "Panty"), sort: 2, image: "/banners/cat-panties.jpg" },
    { slug: "shapewear", name: t("Shapewear", "Shapewear"), sort: 3, image: "/banners/cat-shapewear.jpg" },
  ];
  for (const c of cats) {
    await db.insert(schema.categories).values(c).onConflictDoNothing();
    // Fill a default image only where none was set in admin
    await db.update(schema.categories).set({ image: c.image }).where(and(eq(schema.categories.slug, c.slug), isNull(schema.categories.image)));
  }
  const [bras] = await db.select().from(schema.categories).where(eq(schema.categories.slug, "bras")).limit(1);

  // 3. Products from POS
  for (const code of Object.keys(PRODUCT_COPY)) {
    const r = await syncProductFromPos(code);
    console.log(r.ok ? `✓ POS ${code}: ${r.message}` : `✗ POS ${code}: ${r.message}`);
    const copy = PRODUCT_COPY[code];
    const [p] = await db.select().from(schema.products).where(eq(schema.products.code, code)).limit(1);
    if (!p) continue;
    // Fill copy only on first seed (name still equals the raw POS name)
    if (!p.shortDesc.en) {
      await db
        .update(schema.products)
        .set({
          slug: copy.slug,
          name: copy.name,
          shortDesc: copy.shortDesc,
          description: copy.description,
          highlights: copy.highlights,
          material: copy.material,
          price: copy.price,
          comparePrice: copy.comparePrice,
          sizeChart: copy.sizeChart,
          categoryId: bras?.id ?? null,
          featured: !!copy.featured,
          isNew: !!copy.isNew,
        })
        .where(eq(schema.products.id, p.id));
    }
    const existingOffers = await db.select().from(schema.offers).where(eq(schema.offers.productId, p.id));
    if (!existingOffers.length) {
      await db.insert(schema.offers).values(
        copy.offers.map((o, i) => ({
          productId: p.id,
          qty: o.qty,
          price: o.price,
          comparePrice: o.comparePrice,
          freeShipping: o.freeShipping,
          gift: o.gift,
          label: t(`Buy ${o.qty}`, `Bumili ng ${o.qty}`),
          highlight: !!o.highlight,
          sort: i + 1,
        })),
      );
    }
  }
  console.log("✓ Seed finished");
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
