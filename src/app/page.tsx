import Link from "next/link";
import {
  ArrowRight,
  ShieldCheck,
  UserRound,
  Monitor,
} from "lucide-react";

const sections = [
  {
    title: "Profile",
    description: "Manage your personal information and account details.",
    href: "/profile",
    icon: UserRound,
  },
  {
    title: "Security",
    description: "Manage your password, 2-step verification, and passkeys.",
    href: "/security",
    icon: ShieldCheck,
  },
  {
    title: "Sessions",
    description: "Review devices and recent activity on your account.",
    href: "/sessions",
    icon: Monitor,
  },
];

export default function HomePage() {
  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Account
        </h1>
        <p className="mt-2 text-muted-foreground">
          Manage your account and security settings.
        </p>
      </div>

      <div className="grid gap-4">
        {sections.map((section) => {
          const Icon = section.icon;

          return (
            <Link
              key={section.href}
              href={section.href}
              className="group flex items-center gap-4 rounded-lg border p-5 transition-colors hover:bg-accent"
            >
              <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-muted">
                <Icon className="size-5" />
              </div>

              <div className="min-w-0 flex-1">
                <h2 className="font-medium">{section.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {section.description}
                </p>
              </div>

              <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}