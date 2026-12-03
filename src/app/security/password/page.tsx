"use client";

import { useActionState, useState } from "react";
import { CheckCircle2, Eye, EyeOff, XCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { changePasswordAction, type PasswordFormState } from "./actions";

const initialState: PasswordFormState = { ok: false };

export default function PasswordPage() {
    const [showCurrent, setShowCurrent] = useState(false);
    const [showNew, setShowNew] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [state, formAction, isPending] = useActionState(
        changePasswordAction,
        initialState,
    );

    return (
        <div className="space-y-10">
            <div>
                <h1 className="text-2xl font-semibold tracking-tight">Password</h1>
                <p className="mt-2 text-muted-foreground">
                    Change your account password.
                </p>
            </div>

            <form action={formAction} className="max-w-lg space-y-6">
                <div className="space-y-2">
                    <Label htmlFor="current-password">Current password</Label>

                    <div className="relative">
                        <Input
                            id="current-password"
                            name="currentPassword"
                            type={showCurrent ? "text" : "password"}
                            autoComplete="current-password"
                            aria-invalid={Boolean(state.errors?.currentPassword)}
                            className="pr-10"
                        />

                        <button
                            type="button"
                            onClick={() => setShowCurrent((value) => !value)}
                            className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                            aria-label={
                                showCurrent ? "Hide password" : "Show password"
                            }
                        >
                            {showCurrent ? (
                                <EyeOff className="size-4" />
                            ) : (
                                <Eye className="size-4" />
                            )}
                        </button>
                    </div>

                    {state.errors?.currentPassword && (
                        <p className="text-destructive">
                            {state.errors.currentPassword}
                        </p>
                    )}
                </div>

                <div className="space-y-2">
                    <Label htmlFor="new-password">New password</Label>

                    <div className="relative">
                        <Input
                            id="new-password"
                            name="newPassword"
                            type={showNew ? "text" : "password"}
                            autoComplete="new-password"
                            aria-invalid={Boolean(state.errors?.newPassword)}
                            className="pr-10"
                        />

                        <button
                            type="button"
                            onClick={() => setShowNew((value) => !value)}
                            className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                            aria-label={showNew ? "Hide password" : "Show password"}
                        >
                            {showNew ? (
                                <EyeOff className="size-4" />
                            ) : (
                                <Eye className="size-4" />
                            )}
                        </button>
                    </div>

                    {state.errors?.newPassword ? (
                        <p className="text-destructive">
                            {state.errors.newPassword}
                        </p>
                    ) : (
                        <p className="text-xs text-muted-foreground">
                            Use at least 8 characters.
                        </p>
                    )}
                </div>

                <div className="space-y-2">
                    <Label htmlFor="confirm-password">Confirm new password</Label>

                    <div className="relative">
                        <Input
                            id="confirm-password"
                            name="confirmPassword"
                            type={showConfirm ? "text" : "password"}
                            autoComplete="new-password"
                            aria-invalid={Boolean(state.errors?.confirmPassword)}
                            className="pr-10"
                        />

                        <button
                            type="button"
                            onClick={() => setShowConfirm((value) => !value)}
                            className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                            aria-label={
                                showConfirm ? "Hide password" : "Show password"
                            }
                        >
                            {showConfirm ? (
                                <EyeOff className="size-4" />
                            ) : (
                                <Eye className="size-4" />
                            )}
                        </button>
                    </div>

                    {state.errors?.confirmPassword && (
                        <p className="text-destructive">
                            {state.errors.confirmPassword}
                        </p>
                    )}
                </div>

                <Button type="submit" disabled={isPending}>
                    {isPending ? "Changing..." : "Change password"}
                </Button>

                {state.message && (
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
                )}
            </form>
        </div>
    );
}