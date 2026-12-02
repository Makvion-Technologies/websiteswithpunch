import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ProfileForm } from "@/components/ProfileForm";
import { AlertPrefs } from "@/components/alerts/AlertPrefs";
import { PageHeader } from "@/components/dash/ui";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const session = await getSession();
  if (!session?.user?.id) redirect("/login");
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { name: true, email: true, alertDown: true, alertSsl: true, alertDomain: true },
  });
  if (!user) redirect("/login");

  return (
    <div className="space-y-6">
      <PageHeader title="Profile" description="Your account details and email alerts." />
      {/* Profile card left, alerts right on desktop; stacked on mobile. Equal heights via stretch. */}
      <div className="grid max-w-4xl gap-6 md:grid-cols-2">
        <ProfileForm initialName={user.name || ""} email={user.email} />
        <AlertPrefs
          email={user.email}
          initial={{ alertDown: user.alertDown, alertSsl: user.alertSsl, alertDomain: user.alertDomain }}
        />
      </div>
    </div>
  );
}
