import { redirect } from "next/navigation";

import { refreshSession, type Session } from "@/lib/session";

export async function requireSession(): Promise<Session> {
  const session = await refreshSession();

  if (!session) {
    redirect("/api/auth/login");
  }

  return session;
}
