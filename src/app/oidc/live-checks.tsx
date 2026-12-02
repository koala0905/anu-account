"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { fetchUserinfo, introspect, refreshNow } from "./actions";

type CheckState =
  | { status: "idle" }
  | { status: "loading"; key: string }
  | { status: "error"; key: string; message: string }
  | { status: "done"; key: string; data: unknown };

const buttonClasses =
  "rounded-md border border-neutral-300 px-3 py-1.5 text-sm hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800";

export function LiveChecks() {
  const router = useRouter();
  const [state, setState] = useState<CheckState>({ status: "idle" });

  async function handleRefresh() {
    const ok = await refreshNow();
    if (ok) {
      router.refresh();
    } else {
      router.replace("/");
    }
  }

  async function run(
    key: string,
    task: () => Promise<unknown>,
  ) {
    setState({ status: "loading", key });
    try {
      const data = await task();
      setState({ status: "done", key, data });
    } catch (error) {
      setState({
        status: "error",
        key,
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button type="button" className={buttonClasses} onClick={handleRefresh}>
          Refresh session now
        </button>
        <button
          type="button"
          className={buttonClasses}
          onClick={() => run("userinfo", () => fetchUserinfo())}
        >
          Fetch userinfo
        </button>
        <button
          type="button"
          className={buttonClasses}
          onClick={() => run("introspect-access", () => introspect("access"))}
        >
          Introspect access token
        </button>
        <button
          type="button"
          className={buttonClasses}
          onClick={() =>
            run("introspect-refresh", () => introspect("refresh"))
          }
        >
          Introspect refresh token
        </button>
      </div>

      {state.status === "loading" ? (
        <p className="text-sm text-neutral-500">Loading…</p>
      ) : null}

      {state.status === "error" ? (
        <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300">
          {state.message}
        </div>
      ) : null}

      {state.status === "done" ? (
        <pre className="max-h-96 overflow-auto rounded-lg border border-neutral-200 bg-neutral-50 p-3 font-mono text-xs dark:border-neutral-800 dark:bg-neutral-950">
          {JSON.stringify(state.data, null, 2)}
        </pre>
      ) : null}
    </div>
  );
}