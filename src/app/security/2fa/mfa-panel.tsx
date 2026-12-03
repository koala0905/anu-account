"use client";

import { useActionState, useState } from "react";
import { CheckCircle2, Copy, ShieldCheck, XCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import type { MfaState } from "@/lib/mfa";

import {
    beginTotpAction,
    confirmTotpAction,
    disableTotpAction,
    regenerateRecoveryCodesAction,
    type MfaFormState,
} from "./actions";

const initialState: MfaFormState = { ok: false };

function FormMessage({ state }: { state: MfaFormState }) {
    if (!state.message) {
        return null;
    }

    return (
        <div
            className={
                state.ok
                    ? "flex items-center gap-2 text-sm text-emerald-600"
                    : "flex items-center gap-2 text-sm text-destructive"
            }
        >
            {state.ok ? (
                <CheckCircle2 className="size-4 shrink-0" />
            ) : (
                <XCircle className="size-4 shrink-0" />
            )}
            {state.message}
        </div>
    );
}

function RecoveryCodes({ codes }: { codes: string[] }) {
    return (
        <div className="space-y-3 rounded-lg border border-amber-300 bg-amber-50 p-5 dark:border-amber-900/50 dark:bg-amber-950/30">
            <div>
                <p className="font-medium">Save your recovery codes</p>
                <p className="mt-1 text-sm text-muted-foreground">
                    Each code can be used once if you lose access to your
                    authenticator app. They are shown only once.
                </p>
            </div>

            <ul className="grid grid-cols-2 gap-2 font-mono text-sm">
                {codes.map((code) => (
                    <li
                        key={code}
                        className="rounded-md border bg-background px-3 py-2 tracking-wider"
                    >
                        {code}
                    </li>
                ))}
            </ul>
        </div>
    );
}

export default function MfaPanel({ state }: { state: MfaState }) {
    const [copied, setCopied] = useState(false);
    const [beginState, beginAction, beginPending] = useActionState(
        beginTotpAction,
        initialState,
    );
    const [confirmState, confirmAction, confirmPending] = useActionState(
        confirmTotpAction,
        initialState,
    );
    const [regenState, regenAction, regenPending] = useActionState(
        regenerateRecoveryCodesAction,
        initialState,
    );
    const [disableState, disableAction, disablePending] = useActionState(
        disableTotpAction,
        initialState,
    );

    async function copySecret() {
        if (!beginState.enrollment) {
            return;
        }

        await navigator.clipboard.writeText(beginState.enrollment.secret);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    }

    if (!state.enabled) {
        if (confirmState.ok && confirmState.recoveryCodes) {
            return (
                <section className="space-y-6">
                    {confirmState.recoveryCodes && (
                        <RecoveryCodes codes={confirmState.recoveryCodes} />
                    )}
                    <FormMessage state={confirmState} />
                    <p className="text-sm text-muted-foreground">
                        Reload the page to manage 2-step verification.
                    </p>
                </section>
            );
        }

        if (beginState.enrollment) {
            return (
                <section className="space-y-6">
                    <div className="rounded-lg border p-6">
                        <div className="flex flex-col gap-6 sm:flex-row">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                src={beginState.enrollment.qrDataUrl}
                                alt="Authenticator app QR code"
                                className="size-44 shrink-0 rounded-md border bg-white p-2"
                            />

                            <div className="min-w-0 flex-1 space-y-4">
                                <div>
                                    <p className="font-medium">
                                        Scan the QR code
                                    </p>
                                    <p className="mt-1 text-sm text-muted-foreground">
                                        Use your authenticator app, then enter
                                        the 6-digit code below.
                                    </p>
                                </div>

                                <div className="space-y-2">
                                    <p className="text-sm text-muted-foreground">
                                        Or enter this key manually:
                                    </p>

                                    <div className="flex items-center gap-2">
                                        <code className="min-w-0 flex-1 truncate rounded-md border bg-muted px-3 py-2 font-mono text-sm">
                                            {beginState.enrollment.secret}
                                        </code>

                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={copySecret}
                                        >
                                            <Copy className="size-4" />
                                            {copied ? "Copied" : "Copy"}
                                        </Button>
                                    </div>
                                </div>

                                <form
                                    action={confirmAction}
                                    className="space-y-3"
                                >
                                    <div className="space-y-2">
                                        <Label htmlFor="totp-code">
                                            Verification code
                                        </Label>

                                        <Input
                                            id="totp-code"
                                            name="code"
                                            inputMode="numeric"
                                            autoComplete="one-time-code"
                                            placeholder="123456"
                                            maxLength={6}
                                            aria-invalid={Boolean(
                                                confirmState.errors?.code,
                                            )}
                                        />

                                        {confirmState.errors?.code && (
                                            <p className="text-destructive">
                                                {confirmState.errors.code}
                                            </p>
                                        )}
                                    </div>

                                    <Button type="submit" disabled={confirmPending}>
                                        {confirmPending
                                            ? "Verifying..."
                                            : "Verify and enable"}
                                    </Button>
                                </form>
                            </div>
                        </div>
                    </div>

                    <FormMessage state={confirmState} />
                </section>
            );
        }

        return (
            <section className="space-y-6">
                <div className="rounded-lg border p-6">
                    <div className="flex items-start gap-4">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-muted">
                            <ShieldCheck className="size-5" />
                        </div>

                        <div className="min-w-0 flex-1">
                            <h2 className="font-medium">
                                2-step verification is off
                            </h2>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Use an authenticator app to help protect your
                                account.
                            </p>

                            {state.required && (
                                <p className="mt-2 text-sm text-amber-600">
                                    Your administrator requires 2-step
                                    verification.
                                </p>
                            )}

                            <form action={beginAction} className="mt-5">
                                <Button type="submit" disabled={beginPending}>
                                    {beginPending
                                        ? "Starting..."
                                        : "Set up 2-step verification"}
                                </Button>
                            </form>
                        </div>
                    </div>
                </div>

                <FormMessage state={beginState} />
            </section>
        );
    }

    const remainingAfterSetup = confirmState.recoveryCodes
        ? confirmState.recoveryCodes.length
        : state.recoveryCodesRemaining;

    return (
        <section className="space-y-6">
            <div className="rounded-lg border p-6">
                <div className="flex items-start gap-4">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-muted">
                        <ShieldCheck className="size-5" />
                    </div>

                    <div className="min-w-0 flex-1">
                        <h2 className="font-medium">
                            2-step verification is on
                        </h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Your account has an additional layer of security.
                        </p>

                        <p className="mt-2 text-sm text-muted-foreground">
                            {remainingAfterSetup} recovery{" "}
                            {remainingAfterSetup === 1 ? "code" : "codes"}{" "}
                            remaining.
                        </p>
                    </div>
                </div>
            </div>

            {(confirmState.recoveryCodes ?? regenState.recoveryCodes) && (
                <RecoveryCodes
                    codes={
                        (confirmState.recoveryCodes ??
                            regenState.recoveryCodes) as string[]
                    }
                />
            )}

            <FormMessage state={confirmState} />

            <div className="rounded-lg border p-6">
                <h2 className="font-medium">Recovery codes</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                    Generate a new set of recovery codes. Your old codes stop
                    working immediately.
                </p>

                <form action={regenAction} className="mt-4 space-y-3">
                    <div className="space-y-2">
                        <Label htmlFor="regen-code">Verification code</Label>

                        <Input
                            id="regen-code"
                            name="code"
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            placeholder="123456"
                            maxLength={6}
                            aria-invalid={Boolean(regenState.errors?.code)}
                        />

                        {regenState.errors?.code && (
                            <p className="text-destructive">
                                {regenState.errors.code}
                            </p>
                        )}
                    </div>

                    <Button
                        type="submit"
                        variant="outline"
                        disabled={regenPending}
                    >
                        {regenPending
                            ? "Generating..."
                            : "Generate new recovery codes"}
                    </Button>
                </form>

                <FormMessage state={regenState} />
            </div>

            <div className="rounded-lg border border-destructive/30 p-6">
                <h2 className="font-medium">Turn off 2-step verification</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                    Confirm with a code from your authenticator app or your
                    password.
                </p>

                <form action={disableAction} className="mt-4 space-y-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-2">
                            <Label htmlFor="disable-code">
                                Verification code
                            </Label>
                            <Input
                                id="disable-code"
                                name="code"
                                inputMode="numeric"
                                autoComplete="one-time-code"
                                placeholder="123456"
                                maxLength={6}
                                aria-invalid={Boolean(disableState.errors?.code)}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="disable-password">Password</Label>
                            <Input
                                id="disable-password"
                                name="password"
                                type="password"
                                autoComplete="current-password"
                            />
                        </div>
                    </div>

                    {disableState.errors?.code && (
                        <p className="text-destructive">
                            {disableState.errors.code}
                        </p>
                    )}

                    <Button
                        type="submit"
                        variant="destructive"
                        disabled={disablePending}
                    >
                        {disablePending ? "Turning off..." : "Turn off"}
                    </Button>
                </form>

                <FormMessage state={disableState} />
            </div>
        </section>
    );
}
