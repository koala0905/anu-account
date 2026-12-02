"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    KeyRound,
    LogOut,
    Menu,
    ShieldCheck,
    UserRound,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from "@/components/ui/sheet";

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

export default function MobileNav() {
    const pathname = usePathname();

    return (
        <header className="flex h-16 items-center justify-between border-b px-4 md:hidden">
            <Link href="/" className="text-lg font-semibold tracking-tight">
                Anu
            </Link>

            <Sheet>
                <SheetTrigger
                    render={
                        <Button variant="ghost" size="icon" aria-label="Open menu">
                            <Menu className="size-5" />
                        </Button>
                    }
                />

                <SheetContent side="left" className="w-72 p-0">
                    <SheetHeader className="flex h-16 justify-center border-b px-6">
                        <SheetTitle className="text-left text-lg">Anu</SheetTitle>
                    </SheetHeader>

                    <nav className="p-3">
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
                        <a
                            href="/api/auth/logout"
                            className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                        >
                            <LogOut className="size-4" />

                            Sign out
                        </a>
                    </div>
                </SheetContent>
            </Sheet>
        </header>
    );
}