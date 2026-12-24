import { AppShell } from "@/components/layout/AppShell";
import { ProfileView } from "@/components/dashboard/ProfileView";

export const metadata = { title: "Your profile — Evently" };

export default function ProfilePage() {
  return (
    <AppShell current="profile">
      <ProfileView />
    </AppShell>
  );
}
