import { getProfile } from "@/lib/profile";
import { getSession } from "@/lib/session";
import { notFound } from "next/navigation";
import AvatarUpload from "./avatar-upload";
import ProfileForm from "./profile-form";

export default async function ProfilePage() {
  const session = await getSession();
  const profile = await getProfile(session?.sub ?? "");
  if (!profile) notFound();
  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Profile</h1>
        <p className="mt-2 text-muted-foreground">
          Manage your personal information and account details.
        </p>
      </div>

      <section className="space-y-6">
        <AvatarUpload avatarUrl={profile.avatar_url} />

        <ProfileForm profile={profile} />
      </section>
    </div>
  );
}