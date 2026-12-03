"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    KeyRound,
    LogOut,
    ShieldCheck,
    UserRound,
} from "lucide-react";

const navigation = [
    {
        name: "Profile",
        href: "/profile",
        icon: UserRound,
    },
    {
        name: "Security",
        href: "/security",
        icon: ShieldCheck,
    },
    {
        name: "Sessions",
        href: "/sessions",
        icon: KeyRound,
    },
];

interface SidebarProps {
    name?: string;
    email?: string;
    picture?: string;
}


export default function Sidebar({ name, email, picture }: SidebarProps) {
    const pathname = usePathname();

    return (
        <aside className="hidden w-60 shrink-0 border-r md:block">
            <div className="sticky top-0 flex h-screen flex-col">
                <div className="flex h-16 items-center px-6">
                    <Link
                        href="/"
                        className="text-lg font-semibold tracking-tight"
                    >
                        Anu
                    </Link>
                </div>

                <nav className="flex-1 px-3 py-4">
                    <div className="space-y-1">
                        {navigation.map((item) => {
                            const isActive =
                                pathname === item.href ||
                                pathname.startsWith(`${item.href}/`);

                            const Icon = item.icon;

                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${isActive
                                        ? "bg-accent text-accent-foreground"
                                        : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                                        }`}
                                >
                                    <Icon className="size-4" />

                                    {item.name}
                                </Link>
                            );
                        })}
                    </div>
                </nav>

                <div className="border-t p-3">
                    <div className="flex items-center gap-3 rounded-md px-3 py-3">
                        <div className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted text-sm font-medium">
                            {picture ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                    src={picture}
                                    alt=""
                                    className="size-full rounded-full object-cover"
                                />
                            ) : (
                                "F"
                            )}
                        </div>

                        <div className="min-w-0">
                            <p className="truncate text-sm font-medium">
                                {name || "User"}
                            </p>

                            <p className="truncate text-xs text-muted-foreground">
                                {email || ""}
                            </p>
                        </div>
                    </div>

                    <a
                        href="/api/auth/logout"
                        className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                    >
                        <LogOut className="size-4" />

                        Sign out
                    </a>
                </div>
            </div>
        </aside>
    );
}