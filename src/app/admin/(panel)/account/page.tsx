import { requireUser } from "@/lib/auth";
import { fmt } from "@/lib/admin/i18n";
import { getAdminT } from "@/lib/admin/i18n-server";
import { PageHeader, Section } from "@/components/admin/ui";
import { ChangePasswordForm } from "./ChangePasswordForm";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return { title: (await getAdminT()).account.title };
}

export default async function AccountPage() {
  const user = await requireUser();
  const t = await getAdminT();
  return (
    <div className="mx-auto max-w-md">
      <PageHeader title={t.account.title} description={fmt(t.account.desc, { u: user.username, role: t.roles[user.role] })} />
      <Section>
        <ChangePasswordForm />
      </Section>
    </div>
  );
}
