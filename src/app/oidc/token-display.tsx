"use client";

import { useState } from "react";

interface TokenDisplayProps {
  label: string;
  value: string;
  hint?: string;
}

function maskValue(value: string) {
  if (value.length <= 12) {
    return "•".repeat(value.length);
  }
  const middle = Math.min(20, value.length - 16);
  return `${value.slice(0, 8)}${"•".repeat(middle)}${value.slice(-8)}`;
}

export function TokenDisplay({ label, value, hint }: TokenDisplayProps) {
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard unavailable
    }
  }

  const buttonClasses =
    "rounded border border-neutral-300 px-2 py-0.5 text-xs text-neutral-600 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800";

  return (
    <div className="rounded-lg border border-neutral-200 p-3 dark:border-neutral-800">
      <div className="flex items-center justify-between gap-4">
        <span className="text-sm font-medium">{label}</span>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            className={buttonClasses}
            onClick={() => setRevealed((current) => !current)}
          >
            {revealed ? "Hide" : "Show"}
          </button>
          <button type="button" className={buttonClasses} onClick={copy}>
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      </div>
      <p className="mt-2 break-all font-mono text-xs text-neutral-600 dark:text-neutral-400">
        {revealed ? value : maskValue(value)}
      </p>
      {hint ? (
        <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-500">
          {hint}
        </p>
      ) : null}
    </div>
  );
}