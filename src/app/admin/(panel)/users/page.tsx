import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser, type Role } from "@/lib/auth";
import { formatDate } from "@/lib/admin/time";
import { fmt } from "@/lib/admin/i18n";
import { getAdminT } from "@/lib/admin/i18n-server";
import { PageHeader, Section } from "@/components/admin/ui";
import { CreateUserForm, UserRowActions } from "./UsersClient";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return { title: (await getAdminT()).nav.users };
}

export default async function UsersPage() {
  const me = await requireUser("users");
  const t = await getAdminT();
  const users = await db.select().from(schema.users).orderBy(asc(schema.users.role), asc(schema.users.name));
  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
      <div className="min-w-0">
        <PageHeader title={t.users.title} />
        <ul className="card divide-y divide-line">
          {users.map((u) => (
            <li key={u.id} className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 ${u.active ? "" : "bg-stone-50 opacity-70"}`}>
              <div className="min-w-0">
                <div className="font-medium">
                  {u.name} {u.id === me.id ? <span className="text-xs text-mocha">{t.users.you}</span> : null}
                </div>
                <div className="text-xs text-mocha">
                  @{u.username} · {t.roles[u.role as Role] ?? u.role} · {u.active ? t.users.activeLabel : t.users.lockedLabel} · {fmt(t.users.createdAt, { d: formatDate(u.createdAt) })}
                </div>
              </div>
              <UserRowActions id={u.id} role={u.role as Role} active={u.active} isMe={u.id === me.id} />
            </li>
          ))}
        </ul>
      </div>
      <Section title={t.users.create} className="h-fit xl:sticky xl:top-6">
        <CreateUserForm />
      </Section>
    </div>
  );
}
