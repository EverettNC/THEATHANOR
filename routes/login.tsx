import { createFileRoute, redirect } from "@tanstack/react-router";

/** Sign-in removed — this lab is private / single-owner only. */
export const Route = createFileRoute("/login")({
  beforeLoad: () => {
    throw redirect({ to: "/" });
  },
  component: () => null,
});
