"use client";

import Image from "next/image";
import { useActionState } from "react";

import {
  updateAvatarAction,
  type AvatarFormState,
} from "./actions";

const initialState: AvatarFormState = { ok: false };

export default function AvatarUpload({
  avatarUrl,
}: {
  avatarUrl: string | null;
}) {
  const [state, formAction, isPending] = useActionState(
    updateAvatarAction,
    initialState,
  );

  return (
    <div className="space-y-1">
      <form action={formAction}>
        <label className="group relative block size-16 shrink-0 cursor-pointer overflow-hidden rounded-full bg-muted">
          {avatarUrl && (
            <Image
              src={avatarUrl}
              width={64}
              height={64}
              alt="Profile Picture"
              className="size-full rounded-full object-cover"
            />
          )}

          <input
            type="file"
            name="avatar"
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="sr-only"
            disabled={isPending}
            onChange={(event) => {
              if (event.target.files?.[0]) {
                event.target.form?.requestSubmit();
              }
            }}
          />

          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex h-1/3 items-center justify-center rounded-b-full bg-black/50 text-white opacity-0 transition-opacity group-hover:opacity-100">
            <span className="text-xs font-medium">
              {isPending ? "UPLOADING..." : "EDIT"}
            </span>
          </div>
        </label>
      </form>

      {state.message && (
        <p
          className={`max-w-48 text-xs ${
            state.ok ? "text-emerald-600" : "text-destructive"
          }`}
        >
          {state.message}
        </p>
      )}
    </div>
  );
}