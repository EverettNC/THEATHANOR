import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Beaker, Loader2, Play } from "lucide-react";
import { AppShell } from "@/components/layout/shell";
import { QejcBench } from "@/components/qejc-bench";
import { ResultsBoard } from "@/components/results-board";
import { ProbePanel } from "@/components/probe-panel";
import { ReadButton } from "@/components/read-aloud";
import {
  CATEGORY_LABELS,
  DEFAULT_TEST_BATTERY,
  TEST_KIND_LABELS,
  WING_LABELS,
  type TestKind,
  type TestResult,
} from "@/lib/lab/products";
import { useProductLab } from "@/lib/lab/store";
import { useLabStore } from "@/lib/research/store";
import { isQejc, QEJC_BATTERY } from "@/lib/lab/qejc";
import { MAKE_PRESETS } from "@/lib/lab/make-test";
import { makeLiveTest } from "@/lib/lab/make-test-server";
import { runProtocol } from "@/lib/lab/repeat";
import { useConductor } from "@/lib/conductor/store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { z } from "zod";

const searchSchema = z.object({
  product: z.string().optional(),
});

export const Route = createFileRoute("/tests")({
  validateSearch: searchSchema,
  component: TestsPage,
});

function statusVariant(s: string): "success" | "warn" | "default" | "accent" {
  if (s === "pass") return "success";
  if (s === "conditional" || s === "fail") return "warn";
  if (s === "running") return "accent";
  return "default";
}

function TestsPage() {
  const search = Route.useSearch();
  const products = useProductLab((s) => s.products);
  const tests = useProductLab((s) => s.tests);
  const runTest = useProductLab((s) => s.runTest);
  const runBattery = useProductLab((s) => s.runBattery);
  const fileTest = useProductLab((s) => s.fileTest);
  const purgeProbeNoise = useProductLab((s) => s.purgeProbeNoise);
  const seedDemoIfEmpty = useProductLab((s) => s.seedDemoIfEmpty);
  const ensureQejc = useProductLab((s) => s.ensureQejc);
  const addNotebook = useLabStore((s) => s.addNotebook);

  const [productId, setProductId] = useState(search.product ?? "");
  const [focus, setFocus] = useState("");
  const [busy, setBusy] = useState(false);
  const [lastIds, setLastIds] = useState<string[]>([]);
  const [presetId, setPresetId] = useState(MAKE_PRESETS[0]!.id);
  const [observed, setObserved] = useState("");
  const [making, setMaking] = useState(false);

  useEffect(() => {
    seedDemoIfEmpty();
    purgeProbeNoise();
    const { productId: qid, created, tests: filed } = ensureQejc();
    if (!search.product) setProductId(qid);
    if (created) {
      addNotebook({
        title: "QEJC-01 — first gate opened",
        body: `Quantum Entangled Joint Compressors registered. ${filed.length} expert gates filed. Verdict: HOLD / paper. Entanglement is a pair-match claim, not a measured quantum result. Empirical = 0. No MPNs. No molder.`,
        tags: ["qejc", "first-gate", "hold"],
      });
    }
  }, [seedDemoIfEmpty, purgeProbeNoise, ensureQejc, search.product, addNotebook]);

  useEffect(() => {
    if (search.product) setProductId(search.product);
    else if (!productId && products[0]) setProductId(products[0].id);
  }, [search.product, products, productId]);

  const product = products.find((p) => p.id === productId) ?? null;
  const productTests = useMemo(
    () => tests.filter((t) => t.productId === productId).sort((a, b) => b.createdAt - a.createdAt),
    [tests, productId],
  );

  const runFull = async () => {
    if (!productId || busy) return;
    setBusy(true);
    try {
      await new Promise((r) => setTimeout(r, 400));
      const created = runBattery(productId);
      setLastIds(created.map((c) => c.id));
      toast.success(`Battery complete — ${created.length} expert reports filed`);
    } finally {
      setBusy(false);
    }
  };

  const makeOne = async () => {
    if (!productId || making) return;
    setMaking(true);
    try {
      let simLine = "";
      if (presetId === "cases") {
        const run = runProtocol(1);
        simLine = `${run.passed}/${run.total} cases held. Sim. Not metal. K empty.`;
      }
      const filed = await makeLiveTest({
        data: {
          presetId,
          observed,
          simLine,
          slots: useConductor.getState().livePayload(),
        },
      });
      const row: TestResult = {
        id: `${Date.now().toString(36)}-make`,
        productId,
        kind: filed.kind,
        title: filed.title,
        status: filed.status,
        leadExpertId: filed.leadId,
        leadExpertName: filed.leadName,
        summary: filed.summary,
        method: filed.method,
        findings: filed.findings,
        metrics: [
          { label: "Lane", value: filed.via, ok: filed.live },
          { label: "K", value: "empty", ok: true },
        ],
        recommendations: filed.recommendations,
        openIssues: filed.openIssues,
        mfgReady: false,
        createdAt: Date.now(),
      };
      fileTest(row);
      setLastIds([row.id]);
      addNotebook({
        title: `${filed.title} — ${filed.live ? filed.via : "offline"}`,
        body: [filed.summary, filed.method, ...filed.findings].join("\n"),
        tags: ["test", "qejc", filed.live ? "live" : "offline"],
      });
      toast.success(filed.live ? `Filed on ${filed.via}` : "Filed offline — lane was dark");
      setObserved("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not file the test");
    } finally {
      setMaking(false);
    }
  };

  const runOne = (kind: TestKind, title: string) => {
    if (!productId || busy) return;
    const r = runTest({ productId, kind, title, focus: focus || undefined });
    if (r) {
      setLastIds([r.id]);
      toast.success(`${r.leadExpertName} filed: ${title}`);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <header className="space-y-2">
          <Badge variant="accent">Results</Badge>
          {product && isQejc(product) && <Badge variant="warn">INTERNAL · no public share</Badge>}
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
            What ran. What it means.
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-fg-muted md:text-base">
            Law is the seven cases. First article is the coupon. K is empty until two coupons overlap.
            Paper gates sit at the bottom. They are not the coupon.
          </p>
        </header>

        <ProbePanel />

        <ResultsBoard />

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Make a test</CardTitle>
            <CardDescription>
              Pick what you ran. Write what happened. The live lane files it.
              K stays empty. Sim is not metal.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {MAKE_PRESETS.map((p) => (
                <Button
                  key={p.id}
                  type="button"
                  size="sm"
                  variant={presetId === p.id ? "accent" : "secondary"}
                  className="min-h-10"
                  onClick={() => setPresetId(p.id)}
                >
                  {p.title}
                </Button>
              ))}
            </div>
            <p className="text-xs text-fg-muted">
              {MAKE_PRESETS.find((p) => p.id === presetId)?.hint}
            </p>
            <Textarea
              value={observed}
              onChange={(e) => setObserved(e.target.value)}
              rows={4}
              placeholder="What happened. What you held. What failed. No numbers unless you measured them."
              className="min-h-24"
            />
            <Button
              type="button"
              className="min-h-11"
              disabled={!productId || making}
              onClick={() => void makeOne()}
            >
              {making ? <Loader2 className="h-4 w-4 animate-spin" /> : <Beaker className="h-4 w-4" />}
              Make this test
            </Button>
          </CardContent>
        </Card>

        {product && isQejc(product) && (
          <section className="rounded-[var(--radius-lg)] border border-border bg-bg-elevated p-5">
            <QejcBench />
          </section>
        )}

        <p className="pt-4 text-[10px] font-semibold uppercase tracking-[0.16em] text-fg-subtle">
          Paper gates — not the coupon
        </p>

        <Card>
          <CardContent className="grid gap-4 p-5 md:grid-cols-[1fr_1fr_auto] md:items-end">
            <div className="space-y-1.5">
              <label htmlFor="tprod" className="text-xs font-medium text-fg-muted">
                Product under test
              </label>
              <select
                id="tprod"
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                className="flex h-11 w-full rounded-[var(--radius-sm)] border border-border bg-bg-elevated px-3 text-sm"
              >
                {products.length === 0 && <option value="">No products — register one</option>}
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({WING_LABELS[p.wing]})
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="tfocus" className="text-xs font-medium text-fg-muted">
                Extra focus (optional)
              </label>
              <Input
                id="tfocus"
                value={focus}
                onChange={(e) => setFocus(e.target.value)}
                placeholder="e.g. washdown chemicals, 100k flex cycles"
                className="min-h-11"
              />
            </div>
            <Button
              type="button"
              className="min-h-11"
              disabled={!productId || busy}
              onClick={() => void runFull()}
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              ) : (
                <Play className="h-4 w-4" aria-hidden />
              )}
              Run full battery
            </Button>
          </CardContent>
        </Card>

        {product && isQejc(product) && (
          <p className="text-xs text-fg-muted">
            Paper gates below are class locks, not the repeat loop.{" "}
            <Link to="/drawing" className="text-accent hover:underline">
              Drawing 001
            </Link>{" "}
            stays on its own page.
          </p>
        )}

        {product && (
          <Card>
            <CardHeader className="pb-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">{product.name}</CardTitle>
                  <CardDescription>
                    {CATEGORY_LABELS[product.category]} · {WING_LABELS[product.wing]} ·{" "}
                    {product.materials.join(", ") || "materials TBD"}
                  </CardDescription>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button asChild variant="secondary" size="sm">
                    <Link to="/handoff" search={{ product: product.id }}>
                      Manufacturing packet
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="sm">
                    <Link to="/products">All products</Link>
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-fg-muted">{product.description}</p>
              <div className="flex flex-wrap gap-2">
                { (isQejc(product) ? QEJC_BATTERY : DEFAULT_TEST_BATTERY).map((step) => (
                  <Button
                    key={step.kind}
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="min-h-10"
                    disabled={busy}
                    onClick={() => runOne(step.kind, step.title)}
                  >
                    <Beaker className="h-3.5 w-3.5" aria-hidden />
                    {TEST_KIND_LABELS[step.kind]}
                  </Button>
                ))}
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="min-h-10"
                  disabled={busy}
                  onClick={() => runOne("electrical", "Electrical / harness gate")}
                >
                  Electrical
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="min-h-10"
                  disabled={busy}
                  onClick={() => runOne("safety", "Safety screen")}
                >
                  Safety
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        <section className="space-y-3">
          <h2 className="text-lg font-semibold tracking-tight">
            Filed reports {product ? `· ${productTests.length}` : ""}
          </h2>
          {productTests.length === 0 && (
            <Card>
              <CardContent className="p-6 text-sm text-fg-muted">
                No tests on this product yet. Hit <strong className="text-fg">Run full battery</strong>{" "}
                — specialists file materials through DFM gates automatically.
              </CardContent>
            </Card>
          )}
          {productTests.map((t) => {
            const isNew = lastIds.includes(t.id);
            const speech = [
              t.title,
              `Status ${t.status}.`,
              `Lead ${t.leadExpertName}.`,
              t.summary,
              `Findings. ${t.findings.join(". ")}`,
              `Recommendations. ${t.recommendations.join(". ")}`,
              t.openIssues.length ? `Open issues. ${t.openIssues.join(". ")}` : "",
            ]
              .filter(Boolean)
              .join(" ");
            return (
              <Card
                key={t.id}
                className={isNew ? "border-accent/40 ring-1 ring-accent/20" : undefined}
              >
                <CardHeader className="pb-2">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <CardTitle className="text-sm">{t.title}</CardTitle>
                        <Badge variant={statusVariant(t.status)}>{t.status}</Badge>
                        <Badge variant="default">{TEST_KIND_LABELS[t.kind]}</Badge>
                        {t.mfgReady ? (
                          <Badge variant="success">MFG ready</Badge>
                        ) : (
                          <Badge variant="warn">Hold for MFG</Badge>
                        )}
                      </div>
                      <CardDescription>
                        Lead: {t.leadExpertName} · {new Date(t.createdAt).toLocaleString()}
                      </CardDescription>
                    </div>
                    <ReadButton text={speech} label={t.title} expertId={t.leadExpertId} actionLabel="Speak" />
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm leading-relaxed text-fg-muted">{t.summary}</p>
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-fg-subtle">
                      Method
                    </p>
                    <p className="text-sm text-fg-muted">{t.method}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-fg-subtle">
                      Findings
                    </p>
                    <ul className="mt-1 space-y-1">
                      {t.findings.map((f, i) => (
                        <li key={i} className="text-sm text-fg-muted before:mr-2 before:content-['•']">
                          {f}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {t.metrics.map((m) => (
                      <div
                        key={m.label}
                        className="rounded-[var(--radius-sm)] border border-border bg-bg-elevated px-3 py-2"
                      >
                        <p className="text-[11px] text-fg-subtle">{m.label}</p>
                        <p className="text-sm font-medium text-fg">
                          {m.value}
                          {m.ok === false ? " · action needed" : m.ok ? " · ok" : ""}
                        </p>
                      </div>
                    ))}
                  </div>
                  <div className="grid gap-3 md:grid-cols-2">
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-fg-subtle">
                        Recommendations
                      </p>
                      <ul className="mt-1 space-y-1">
                        {t.recommendations.map((r, i) => (
                          <li key={i} className="text-sm text-fg-muted before:mr-2 before:content-['•']">
                            {r}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-fg-subtle">
                        Open issues
                      </p>
                      <ul className="mt-1 space-y-1">
                        {t.openIssues.map((o, i) => (
                          <li key={i} className="text-sm text-fg-muted before:mr-2 before:content-['•']">
                            {o}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </section>
      </div>
    </AppShell>
  );
}
