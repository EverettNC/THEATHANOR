import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "@/lib/athanor/page-title";
import { pageHead } from "@/lib/athanor/page-title";
import { GROK_PROVIDERS, authEnabled, signIn } from "@/lib/auth/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const Route = createFileRoute("/login")({
  ...pageHead("Sign in"),
  component: Login,
});

function Login() {
  return (
    <main className="lab-grid flex min-h-[calc(100dvh-var(--grok-banner-h,0px))] items-center justify-center p-6">
      <Card className="w-full max-w-md border-border bg-surface/95">
        <CardHeader>
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-fg-subtle">
            THE ATHANOR
          </p>
          <CardTitle className="text-xl">Sign in</CardTitle>
          <CardDescription>
            Optional — research works without an account. Sign in to personalize your session
            across devices when deployed.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {authEnabled ? (
            GROK_PROVIDERS.map((p) => (
              <Button
                key={p.providerId}
                type="button"
                variant="secondary"
                className="w-full justify-center"
                onClick={() => signIn(p.providerId, { callbackURL: "/" })}
              >
                Continue with {p.label}
              </Button>
            ))
          ) : (
            <p className="text-sm text-fg-muted">Sign-in is disabled in this environment.</p>
          )}
          <Button asChild variant="ghost" className="w-full">
            <Link to="/">Back to lab</Link>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
