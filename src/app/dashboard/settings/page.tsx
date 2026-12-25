import { getCurrentActor } from "@/lib/auth/session";
import { getOwnAccount } from "@/modules/auth/account-service";
import { AccountSettings } from "@/components/dashboard/account-settings";

export const dynamic = "force-dynamic";

export default async function AccountSettingsPage() {
  const actor = await getCurrentActor();
  const account = await getOwnAccount(actor);
  const activeRoles = account.roleAssignments
    .filter((item) => item.status === "ACTIVE")
    .map((item) => item.role);

  return (
    <AccountSettings
      email={account.email}
      preferences={account.notificationPreferences}
      accountMeta={{
        accountType: account.profile?.accountType ?? "BUYER",
        emailVerified: Boolean(account.emailVerifiedAt),
        phone: account.phone,
        phoneVerified: Boolean(account.phoneVerifiedAt),
        isAdmin:
          activeRoles.includes("ADMIN") || activeRoles.includes("SUPER_ADMIN"),
        createdAt: account.createdAt,
        lastLoginAt: account.lastLoginAt,
      }}
    />
  );
}
