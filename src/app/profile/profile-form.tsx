"use client";

import { useActionState, useState } from "react";
import { AtSign, BadgeCheck, BadgeX, CheckCircle2, Mail, Pencil, UserRound, XCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import type { Profile } from "@/lib/profile";

import { updateProfileAction, type ProfileFormState } from "./actions";

const initialState: ProfileFormState = { ok: false };

export default function ProfileForm({ profile }: { profile: Profile }) {
  const [isEditing, setIsEditing] = useState(false);
  const [state, formAction, isPending] = useActionState(
    updateProfileAction,
    initialState,
  );
  const [lastState, setLastState] = useState(initialState);
  const [displayState, setDisplayState] = useState<ProfileFormState>(
    initialState,
  );

  if (lastState !== state) {
    setLastState(state);
    setDisplayState(state);

    if (state.ok) {
      setIsEditing(false);
    }
  }

  if (!isEditing) {
    return (
      <div>
        <div className="rounded-lg border">
          <div className="flex items-center justify-between border-b p-5">
            <p className="font-medium">Profile details</p>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setDisplayState(initialState);
                setIsEditing(true);
              }}
            >
              <Pencil className="size-4" />
              Edit
            </Button>
          </div>

          <div className="flex items-center gap-4 border-b p-5">
            <AtSign className="size-5 text-muted-foreground" />

            <div className="min-w-0 flex-1">
              <p className="font-medium">Display name</p>
              <p className="mt-1 text-muted-foreground">
                {profile.display_name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 border-b p-5">
            <UserRound className="size-5 text-muted-foreground" />

            <div className="min-w-0 flex-1">
              <p className="font-medium">Name</p>
              <p className="mt-1 text-muted-foreground">
                {profile.given_name} {profile.family_name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 p-5">
            <Mail className="size-5 text-muted-foreground" />

            <div className="min-w-0 flex-1">
              <p className="font-medium">Email</p>
              <p className="mt-1 text-muted-foreground whitespace-nowrap">
                {profile.email}
                {profile.email_verified ? (
                  <BadgeCheck
                    className="ml-1 inline size-4 align-text-bottom text-green-500"
                    aria-label="Verified"
                  />
                ) : (
                  <BadgeX
                    className="ml-1 inline size-4 align-text-bottom text-red-500"
                    aria-label="Not Verified"
                  />
                )}
              </p>
            </div>
          </div>
        </div>

        {displayState.message && (
          <div
            className={
              displayState.ok
                ? "flex items-center gap-2 text-sm text-emerald-600"
                : "flex items-center gap-2 text-sm text-destructive"
            }
          >
            {displayState.ok ? (
              <CheckCircle2 className="size-4 shrink-0" />
            ) : (
              <XCircle className="size-4 shrink-0" />
            )}
            {displayState.message}
          </div>
        )}
      </div>
    );
  }

  return (
    <form action={formAction}>
      <div className="rounded-lg border">
        <div className="flex items-center justify-between border-b p-5">
          <p className="font-medium">Edit profile</p>

          <div className="flex items-center gap-3">
            <Button type="submit" disabled={isPending}>
              {isPending ? "Saving..." : "Save"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setIsEditing(false);
              }}
            >
              Cancel
            </Button>
          </div>
        </div>

        <div className="flex items-start gap-4 border-b p-5">
          <AtSign className="mt-2 size-5 text-muted-foreground" />

          <div className="min-w-0 flex-1 space-y-2">
            <Label htmlFor="display_name">Display name</Label>
            <Input
              id="display_name"
              name="display_name"
              defaultValue={profile.display_name}
              aria-invalid={Boolean(displayState.errors?.display_name)}
            />
            {displayState.errors?.display_name && (
              <p className="text-destructive">
                {displayState.errors.display_name}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-start gap-4 border-b p-5">
          <UserRound className="mt-2 size-5 text-muted-foreground" />

          <div className="min-w-0 flex-1">
            <p className="font-medium">Name</p>

            <div className="mt-2 grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="given_name">Given name</Label>
                <Input
                  id="given_name"
                  name="given_name"
                  defaultValue={profile.given_name}
                  aria-invalid={Boolean(displayState.errors?.given_name)}
                />
                {displayState.errors?.given_name && (
                  <p className="text-destructive">
                    {displayState.errors.given_name}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="family_name">Family name</Label>
                <Input
                  id="family_name"
                  name="family_name"
                  defaultValue={profile.family_name}
                  aria-invalid={Boolean(displayState.errors?.family_name)}
                />
                {displayState.errors?.family_name && (
                  <p className="text-destructive">
                    {displayState.errors.family_name}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-start gap-4 p-5">
          <Mail className="mt-2 size-5 text-muted-foreground" />

          <div className="min-w-0 flex-1 space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              defaultValue={profile.email}
              aria-invalid={Boolean(displayState.errors?.email)}
            />
            {displayState.errors?.email && (
              <p className="text-destructive">{displayState.errors.email}</p>
            )}
          </div>
        </div>
      </div>

      {displayState.message && (
        <div
          className={
            displayState.ok
              ? "flex items-center gap-2 text-sm text-emerald-600"
              : "flex items-center gap-2 text-sm text-destructive"
          }
        >
          {displayState.ok ? (
            <CheckCircle2 className="size-4 shrink-0" />
          ) : (
            <XCircle className="size-4 shrink-0" />
          )}
          {displayState.message}
        </div>
      )}
    </form>
  );
}