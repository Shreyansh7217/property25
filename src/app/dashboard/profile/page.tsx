import { getCurrentActor } from "@/lib/auth/session";
import { getOwnAccount } from "@/modules/auth/account-service";
import { ProfileEditor } from "@/components/dashboard/profile-editor";

export const dynamic = "force-dynamic";

export default async function AccountProfilePage() {
  const account = await getOwnAccount(await getCurrentActor());
  return <ProfileEditor account={account} />;
}
