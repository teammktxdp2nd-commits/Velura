import { requireUser, ROLE_ACCESS } from "@/lib/auth";
import { pendingCount } from "@/lib/admin/orders";
import { AdminShell } from "@/components/admin/AdminShell";
import { logoutAction } from "../auth-actions";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const sections = ROLE_ACCESS[user.role];
  const pending = sections.includes("orders") ? await pendingCount(user) : 0;
  return (
    <AdminShell sections={sections} userName={user.name} role={user.role} pending={pending} logout={logoutAction}>
      {children}
    </AdminShell>
  );
}
