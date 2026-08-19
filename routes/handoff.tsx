import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Download, Factory, PackageCheck } from "lucide-react";
import { AppShell } from "@/components/layout/shell";
import { ReadButton } from "@/components/read-aloud";
import {
  CATEGORY_LABELS,
  TEST_KIND_LABELS,
  WING_LABELS,
  mfgPacketMarkdown,
} from "@/lib/lab/products";
import { useProductLab } from "@/lib/lab/store";
import { isQejc } from "@/lib/lab/qejc";
import { downloadTextFile } from "@/lib/speech";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { z } from "zod";

const searchSchema = z.object({
  product: z.string().optional(),
});

export const Route = createFileRoute("/handoff")({
  validateSearch: searchSchema,
  component: HandoffPage,
});

function HandoffPage() {
  const search = Route.useSearch();
  const products = useProductLab((s) => s.products);
  const tests = useProductLab((s) => s.tests);
  const seedDemoIfEmpty = useProductLab((s) => s.seedDemoIfEmpty);
  const [productId, setProductId] = useState(search.product ?? "");

  useEffect(() => {
    seedDemoIfEmpty();
  }, [seedDemoIfEmpty]);

  useEffect(() => {
    if (search.product) setProductId(search.product);
    else if (!productId && products[0]) setProductId(products[0].id);
  }, [search.product, products, productId]);

  const product = products.find((p) => p.id === productId) ?? null;
  const productTests = useMemo(
    () =>
      tests
        .filter((t) => t.productId === productId)
        .sort((a, b) => b.createdAt - a.createdAt),
    [tests, productId],
  );

  const openIssues = productTests.flatMap((t) => t.openIssues);
  const holds = productTests.filter((t) => t.status === "fail" || !t.mfgReady);
  const packet = product ? mfgPacketMarkdown(product, productTests) : "";

  const downloadPacket = () => {
    if (!product || !packet) return;
    const ok = downloadTextFile(`${product.sku || product.name}-mfg-packet.md`, packet);
    if (ok) toast.success("Manufacturing packet downloaded");
    else {
      void navigator.clipboard?.writeText(packet).then(
        () => toast.success("Download blocked — packet copied to clipboard"),
        () => toast.error("Could not export packet"),
      );
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <header className="space-y-2">
          <Badge variant="success">Manufacturing Handoff</Badge>
          {product && isQejc(product) && <Badge variant="warn">INTERNAL · no public share</Badge>}
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
            {product && isQejc(product)
              ? "QEJC packet stays in the office"
              : "Take test results to the maker"}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-fg-muted md:text-base">
            {product && isQejc(product)
              ? "This packet is for Everett and this desk only. No molder, no deck, no public file until the pair has solid, testable, repeatable numbers."
              : "One packet per product: description, materials, every expert test, open issues, and a go/hold gate."}
          </p>
        </header>

        <Card>
          <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-end">
            <div className="min-w-0 flex-1 space-y-1.5">
              <label htmlFor="hprod" className="text-xs font-medium text-fg-muted">
                Product packet
              </label>
              <select
                id="hprod"
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                className="flex h-11 w-full rounded-[var(--radius-sm)] border border-border bg-bg-elevated px-3 text-sm"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <Button
              type="button"
              className="min-h-11"
              disabled={!product || productTests.length === 0}
              onClick={downloadPacket}
            >
              <Download className="h-4 w-4" aria-hidden />
              Download MFG packet
            </Button>
            <Button asChild variant="secondary" className="min-h-11">
              <Link to="/tests" search={product ? { product: product.id } : undefined}>
                Back to tests
              </Link>
            </Button>
          </CardContent>
        </Card>

        {product && (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              <Card>
                <CardContent className="p-4">
                  <p className="text-xs text-fg-subtle">Tests filed</p>
                  <p className="text-2xl font-semibold tabular-nums">{productTests.length}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-xs text-fg-subtle">Holds / not MFG-ready</p>
                  <p className="text-2xl font-semibold tabular-nums">{holds.length}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-xs text-fg-subtle">Open issues</p>
                  <p className="text-2xl font-semibold tabular-nums">{openIssues.length}</p>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Factory className="h-4 w-4 text-accent" aria-hidden />
                      <CardTitle className="text-base">{product.name}</CardTitle>
                    </div>
                    <CardDescription>
                      {product.sku || "No SKU"} · {CATEGORY_LABELS[product.category]} ·{" "}
                      {WING_LABELS[product.wing]}
                    </CardDescription>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {productTests.length === 0 ? (
                      <Badge variant="warn">No tests — run battery</Badge>
                    ) : holds.length === 0 ? (
                      <Badge variant="success">
                        <PackageCheck className="mr-1 h-3 w-3" aria-hidden />
                        Pilot review ready
                      </Badge>
                    ) : (
                      <Badge variant="warn">Hold — close issues</Badge>
                    )}
                    <ReadButton
                      text={packet || product.name}
                      label={`Packet ${product.name}`}
                      actionLabel="Speak"
                      prominent
                    />
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-3 md:grid-cols-2">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-fg-subtle">
                      Materials
                    </p>
                    <p className="text-sm text-fg-muted">
                      {product.materials.join(", ") || "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-fg-subtle">
                      Target use
                    </p>
                    <p className="text-sm text-fg-muted">{product.targetUse || "—"}</p>
                  </div>
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-fg-subtle">
                    Description
                  </p>
                  <p className="text-sm leading-relaxed text-fg-muted">
                    {product.description || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-fg-subtle">
                    Manufacturer notes
                  </p>
                  <p className="text-sm leading-relaxed text-fg-muted">
                    {product.manufacturerNotes || "—"}
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="text-sm font-semibold">Test index</p>
                  {productTests.length === 0 && (
                    <p className="text-sm text-fg-muted">
                      Nothing filed.{" "}
                      <Link to="/tests" search={{ product: product.id }} className="text-accent underline">
                        Run the battery
                      </Link>{" "}
                      first.
                    </p>
                  )}
                  {productTests.map((t) => (
                    <div
                      key={t.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-border bg-bg-elevated px-3 py-2.5"
                    >
                      <div>
                        <p className="text-sm font-medium">{t.title}</p>
                        <p className="text-xs text-fg-subtle">
                          {t.leadExpertName} · {TEST_KIND_LABELS[t.kind]}
                        </p>
                      </div>
                      <div className="flex gap-1.5">
                        <Badge variant={t.status === "pass" ? "success" : "warn"}>
                          {t.status}
                        </Badge>
                        <Badge variant={t.mfgReady ? "success" : "default"}>
                          {t.mfgReady ? "MFG ready" : "hold"}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>

                {openIssues.length > 0 && (
                  <div>
                    <p className="text-sm font-semibold">All open issues (close before steel)</p>
                    <ul className="mt-2 space-y-1">
                      {openIssues.map((o, i) => (
                        <li key={i} className="text-sm text-fg-muted before:mr-2 before:content-['•']">
                          {o}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </AppShell>
  );
}
