import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { requireSession } from "@/lib/auth";
import { getMfaState } from "@/lib/mfa";

import MfaPanel from "./mfa-panel";

export default async function TwoFactorPage() {
    const session = await requireSession();
    const state = await getMfaState(session.sub);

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

                <h1 className="text-2xl font-semibold tracking-tight">
                    2-step verification
                </h1>
                <p className="mt-2 text-muted-foreground">
                    Add an extra layer of protection to your account.
                </p>
            </div>

            <MfaPanel state={state} />
        </div>
    );
}
