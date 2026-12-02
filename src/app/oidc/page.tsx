import { redirect } from "next/navigation";

import { LiveChecks } from "./live-checks";
import { TokenDisplay } from "./token-display";
import { getOidcViewData } from "./data";

function initials(name?: string, email?: string) {
  const source = name?.trim() ?? email?.trim() ?? "?";

  return source
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function formatDuration(totalSeconds: number) {
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const parts: string[] = [];
  if (days) parts.push(`${days}d`);
  if (hours) parts.push(`${hours}h`);
  if (minutes) parts.push(`${minutes}m`);
  if (seconds) parts.push(`${seconds}s`);

  return parts.join(" ");
}

function formatTime(epochSeconds: number) {
  return new Date(epochSeconds * 1000).toISOString();
}

function formatClaim(value: unknown) {
  if (value === undefined) {
    return "";
  }
  if (typeof value === "object" && value !== null) {
    return JSON.stringify(value);
  }
  return String(value);
}

function ClaimRow({ name, value }: { name: string; value: unknown }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="text-neutral-500 dark:text-neutral-400">{name}</dt>
      <dd className="break-all text-right font-mono text-xs">
        {formatClaim(value)}
      </dd>
    </div>
  );
}

function ClaimList({
  title,
  claims,
}: {
  title: string;
  claims: Record<string, unknown>;
}) {
  return (
    <div>
      <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
        {title}
      </h2>
      <dl className="mt-3 space-y-2">
        {Object.entries(claims).map(([name, value]) => (
          <ClaimRow key={name} name={name} value={value} />
        ))}
      </dl>
    </div>
  );
}

export default async function OidcPage() {
  const view = await getOidcViewData();

  if (!view) {
    redirect("/");
  }

  const {
    session,
    rawSessionJwt,
    idTokenClaims,
    sessionClaims,
    accessRemaining,
    idleElapsed,
    needsRefresh,
  } = view;

  const sectionClasses =
    "rounded-xl border border-neutral-200 p-6 shadow-sm dark:border-neutral-800";

  return (
    <main className="flex min-h-full flex-1 justify-center p-6">
      <div className="w-full max-w-3xl space-y-6">
        <nav className="flex items-center justify-between text-sm">
          <a
            href="/profile"
            className="text-neutral-600 hover:underline dark:text-neutral-300"
          >
            ← Profile
          </a>
          <a href="/api/auth/logout" className="hover:underline">
            Sign out
          </a>
        </nav>

        <section className={sectionClasses}>
          <div className="flex items-center gap-4">
            {session.picture ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={session.picture}
                alt=""
                className="size-16 rounded-full"
              />
            ) : (
              <div className="flex size-16 items-center justify-center rounded-full bg-black text-xl text-white dark:bg-white dark:text-black">
                {initials(session.name, session.email)}
              </div>
            )}
            <div>
              <h1 className="text-2xl font-semibold">
                {session.name || session.email || "Account"}
              </h1>
              {session.email ? (
                <p className="text-neutral-500 dark:text-neutral-400">
                  {session.email}
                  {session.email_verified ? (
                    <span className="ml-2 text-emerald-600 dark:text-emerald-400">
                      verified
                    </span>
                  ) : null}
                </p>
              ) : null}
              <p className="break-all font-mono text-xs text-neutral-500 dark:text-neutral-400">
                {session.sub}
              </p>
            </div>
          </div>
        </section>

        <section className={`${sectionClasses} space-y-5`}>
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="rounded-lg bg-neutral-50 p-3 dark:bg-neutral-950">
              <p className="text-sm text-neutral-500 dark:text-neutral-400">
                Access token expires
              </p>
              <p className="text-sm font-medium">
                {formatTime(session.expires_at)}
              </p>
              <p className="mt-1 text-sm">
                {formatDuration(accessRemaining)} left
              </p>
            </div>
            <div className="rounded-lg bg-neutral-50 p-3 dark:bg-neutral-950">
              <p className="text-sm text-neutral-500 dark:text-neutral-400">
                Last active
              </p>
              <p className="text-sm font-medium">
                {formatTime(session.last_active_at)}
              </p>
              <p className="mt-1 text-sm">
                {formatDuration(idleElapsed)} ago
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span
              className={
                needsRefresh
                  ? "rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-950 dark:text-amber-300"
                  : "rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
              }
            >
              {needsRefresh ? "Refresh required" : "Token fresh"}
            </span>
            <span className="text-xs text-neutral-500 dark:text-neutral-400">
              Session JWT exp:{" "}
              {typeof sessionClaims?.exp === "number"
                ? formatTime(sessionClaims.exp)
                : "—"}
            </span>
          </div>
        </section>

        <section className={`${sectionClasses} space-y-4`}>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
            Tokens
          </h2>
          <TokenDisplay
            label="Access token"
            value={session.access_token}
            hint={`Issued by local session store · expires in ${formatDuration(accessRemaining)}`}
          />
          <TokenDisplay
            label="Refresh token"
            value={session.refresh_token ?? "(none)"}
            hint={
              session.refresh_token
                ? "Used to renew the access token when it expires"
                : "No refresh token was issued by the authorization server"
            }
          />
          <TokenDisplay
            label="ID token (raw)"
            value={session.id_token ?? "(none)"}
            hint={
              session.id_token
                ? "Raw JWT, decoded claims shown below"
                : "No ID token was returned"
            }
          />
          <TokenDisplay
            label="Session JWT (cookie)"
            value={rawSessionJwt ?? "(none)"}
            hint="Signed app-level session cookie (HS256)"
          />
        </section>

        {idTokenClaims ? (
          <section className={sectionClasses}>
            <ClaimList title="ID token claims" claims={idTokenClaims} />
          </section>
        ) : null}

        {sessionClaims ? (
          <section className={sectionClasses}>
            <ClaimList title="Session information" claims={sessionClaims} />
          </section>
        ) : null}

        <section className={sectionClasses}>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
            Checks &amp; refresh
          </h2>
          <div className="mt-4">
            <LiveChecks />
          </div>
        </section>
      </div>
    </main>
  );
}