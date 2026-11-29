import { createFileRoute } from "@tanstack/react-router";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { approve, readApprovals, withdraw } from "@/lib/lab/approvals.server";
import type { OfficeVault } from "@/lib/without-regret/types";

// GET: the approvals record.
// POST { product, what }: Everett approves a design as it stands.
// POST { noteId, what }: Everett approves a filed crew improvement into the product's
//   design. The text is read from the filed note on the server, never taken from the page.
// POST { withdraw: id }: Everett withdraws an approval (kept on the record, stamped).
export const Route = createFileRoute("/api/approvals")({
  server: {
    handlers: {
      GET: async () => Response.json(await readApprovals()),
      POST: async ({ request }) => {
        try {
          const body = (await request.json()) as { product?: string; what?: string; withdraw?: string; noteId?: string };
          if (body.withdraw) return Response.json(await withdraw(body.withdraw));
          if (body.noteId) {
            const vault = JSON.parse(
              await readFile(join(process.cwd(), "docs/without-regret/lab-vault.json"), "utf8"),
            ) as OfficeVault;
            const note = vault.notebook.find((n) => n.id === body.noteId);
            if (!note || !note.tags.includes("crew")) throw new Error("That filed improvement is not on the record.");
            // Crew notes carry their product id as the last tag.
            const product = note.tags[note.tags.length - 1];
            return Response.json(
              await approve(product, body.what ?? `Improvement approved into the design: ${note.title}`, {
                noteId: note.id,
                text: note.body,
              }),
            );
          }
          return Response.json(await approve(body.product ?? "", body.what ?? ""));
        } catch (err) {
          return Response.json({ error: err instanceof Error ? err.message : "Approval failed." }, { status: 400 });
        }
      },
    },
  },
});
