import { createFileRoute } from "@tanstack/react-router";
import { approve, readApprovals, withdraw } from "@/lib/lab/approvals.server";

// GET: the approvals record. POST { product, what }: Everett approves.
// POST { withdraw: id }: Everett withdraws an approval (kept on the record, stamped).
export const Route = createFileRoute("/api/approvals")({
  server: {
    handlers: {
      GET: async () => Response.json(await readApprovals()),
      POST: async ({ request }) => {
        try {
          const body = (await request.json()) as { product?: string; what?: string; withdraw?: string };
          if (body.withdraw) return Response.json(await withdraw(body.withdraw));
          return Response.json(await approve(body.product ?? "", body.what ?? ""));
        } catch (err) {
          return Response.json({ error: err instanceof Error ? err.message : "Approval failed." }, { status: 400 });
        }
      },
    },
  },
});
