import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getAdminT } from "@/lib/admin/i18n-server";
import { LangSwitch } from "@/components/admin/LangSwitch";
import { LoginForm } from "./LoginForm";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return { title: (await getAdminT()).login.title };
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const user = await getSessionUser();
  if (user) redirect("/admin");
  const { next } = await searchParams;
  const t = await getAdminT();
  return (
    <div className="flex min-h-dvh items-center justify-center bg-sand px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <div className="font-display text-4xl font-semibold tracking-tight text-espresso">Velura</div>
          <div className="mt-1 text-xs font-semibold uppercase tracking-[0.25em] text-mocha">{t.login.subtitle}</div>
        </div>
        <div className="card p-6 shadow-soft">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h1 className="text-lg font-semibold">{t.login.title}</h1>
            <LangSwitch />
          </div>
          <LoginForm next={typeof next === "string" ? next : ""} />
        </div>
      </div>
    </div>
  );
}
