import { requireProfile } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/constants";
import { PasswordForm, ProfileForm } from "./ProfileForms";

export default async function ProfilePage() {
  const { supabase, profile, email } = await requireProfile();
  const { data: extra } = await supabase.from("profiles").select("position, phone").eq("id", profile.id).maybeSingle();
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">ข้อมูลของฉัน</h1>
      <ProfileForm
        fullName={profile.full_name}
        position={extra?.position ?? ""}
        phone={extra?.phone ?? ""}
        email={email}
        role={ROLE_LABELS[profile.role]}
      />
      <PasswordForm />
    </div>
  );
}
