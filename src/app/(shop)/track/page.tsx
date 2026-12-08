import { getLang } from "@/lib/i18n/server";
import { DICTS } from "@/lib/i18n/dict";
import { TrackForm } from "@/components/shop/order-tracked";

export default async function TrackPage({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const t = DICTS[await getLang()];
  const { code } = await searchParams;
  return (
    <div className="container-v pb-10 pt-12">
      <div className="mb-8 text-center">
        <h1 className="h-display text-4xl sm:text-5xl">{t.order.trackTitle}</h1>
        <p className="mt-3 text-cocoa">{t.order.trackText}</p>
      </div>
      <TrackForm initialCode={code || ""} />
    </div>
  );
}
