import Link from "next/link";
import {
    ArrowRight,
    KeyRound,
    ShieldCheck,
    Smartphone,
} from "lucide-react";

const securityOptions = [
    {
        title: "Password",
        description: "Change your account password.",
        href: "/security/password",
        icon: KeyRound,
    },
    {
        title: "2-step verification",
        description: "Add an extra layer of protection to your account.",
        href: "/security/2fa",
        icon: ShieldCheck,
    },
    {
        title: "Passkeys",
        description: "Sign in securely without a password.",
        href: "/security/passkeys",
        icon: Smartphone,
    },
];

export default function SecurityPage() {
    return (
        <div className="space-y-10">
            <div>
                <h1 className="text-2xl font-semibold tracking-tight">Security</h1>
                <p className="mt-2 text-muted-foreground">
                    Manage how you protect your account.
                </p>
            </div>

            <div className="rounded-lg border">
                {securityOptions.map((option, index) => {
                    const Icon = option.icon;

                    return (
                        <Link
                            key={option.href}
                            href={option.href}
                            className={`group flex items-center gap-4 p-5 transition-colors hover:bg-accent ${index !== securityOptions.length - 1 ? "border-b" : ""
                                }`}
                        >
                            <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-muted">
                                <Icon className="size-5" />
                            </div>

                            <div className="min-w-0 flex-1">
                                <h2 className="font-medium">{option.title}</h2>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    {option.description}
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