import { Monitor, Smartphone } from "lucide-react";

const sessions = [
    {
        id: "current",
        device: "Mac",
        browser: "Chrome",
        location: "Vancouver, Canada",
        lastActive: "Active now",
        current: true,
        icon: Monitor,
    },
    {
        id: "mobile",
        device: "iPhone",
        browser: "Safari",
        location: "Vancouver, Canada",
        lastActive: "2 days ago",
        current: false,
        icon: Smartphone,
    },
];

export default function SessionsPage() {
    return (
        <div className="space-y-10">
            <div>
                <h1 className="text-2xl font-semibold tracking-tight">Sessions</h1>
                <p className="mt-2 text-muted-foreground">
                    Review devices and recent activity on your account.
                </p>
            </div>

            <section className="space-y-4">
                <h2 className="text-sm font-medium">Your sessions</h2>

                <div className="rounded-lg border">
                    {sessions.map((session) => {
                        const Icon = session.icon;

                        return (
                            <div
                                key={session.id}
                                className="flex items-center gap-4 border-b p-5 last:border-b-0"
                            >
                                <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-muted">
                                    <Icon className="size-5" />
                                </div>

                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2">
                                        <p className="text-sm font-medium">
                                            {session.device}
                                        </p>

                                        {session.current && (
                                            <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                                                Current
                                            </span>
                                        )}
                                    </div>

                                    <p className="mt-1 text-sm text-muted-foreground">
                                        {session.browser} · {session.location}
                                    </p>

                                    <p className="mt-1 text-xs text-muted-foreground">
                                        {session.lastActive}
                                    </p>
                                </div>

                                {!session.current && (
                                    <button
                                        type="button"
                                        className="text-sm font-medium text-muted-foreground hover:text-foreground"
                                    >
                                        Sign out
                                    </button>
                                )}
                            </div>
                        );
                    })}
                </div>
            </section>
        </div>
    );
}