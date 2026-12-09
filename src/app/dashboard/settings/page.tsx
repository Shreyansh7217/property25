import { getCurrentActor } from "@/lib/auth/session";
import { getOwnAccount } from "@/modules/auth/account-service";
import { AccountSettings } from "@/components/dashboard/account-settings";

export const dynamic = "force-dynamic";

export default async function AccountSettingsPage() {
  const account = await getOwnAccount(await getCurrentActor());
  return <AccountSettings email={account.email} preferences={account.notificationPreferences} />;
}
