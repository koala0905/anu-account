import Link from "next/link";
import { ArrowLeft, Fingerprint } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function PasskeysPage() {
    const passkeys: Array<{
        id: string;
        name: string;
        createdAt: string;
        lastUsed: string;
    }> = [];

    return (
        <div className="space-y-10">
            <div>
                <Link
                    href="/security"
                    className="mb-4 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
                >
                    <ArrowLeft className="size-4" />
                    Security
                </Link>

                <h1 className="text-2xl font-semibold tracking-tight">Passkeys</h1>
                <p className="mt-2 text-muted-foreground">
                    Sign in securely without a password.
                </p>
            </div>

            <section className="rounded-lg border p-6">
                <div className="flex items-start gap-4">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-muted">
                        <Fingerprint className="size-5" />
                    </div>

                    <div className="min-w-0 flex-1">
                        <h2 className="font-medium">Passkeys</h2>

                        <p className="mt-1 text-sm text-muted-foreground">
                            Use your device&apos;s biometrics or screen lock to sign in
                            without a password.
                        </p>

                        <Button className="mt-5">Create a passkey</Button>
                    </div>
                </div>
            </section>

            {passkeys.length > 0 && (
                <section className="space-y-4">
                    <h2 className="text-sm font-medium">Your passkeys</h2>

                    <div className="rounded-lg border">
                        {passkeys.map((passkey) => (
                            <div
                                key={passkey.id}
                                className="flex items-center gap-4 border-b p-5 last:border-b-0"
                            >
                                <Fingerprint className="size-5 text-muted-foreground" />

                                <div className="min-w-0 flex-1">
                                    <p className="text-sm font-medium">{passkey.name}</p>
                                    <p className="mt-1 text-xs text-muted-foreground">
                                        Created {passkey.createdAt} · Last used {passkey.lastUsed}
                                    </p>
                                </div>

                                <Button variant="outline" size="sm">
                                    Remove
                                </Button>
                            </div>
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
}