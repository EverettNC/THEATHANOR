import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ClipboardCheck, Plus, Trash2 } from "lucide-react";
import { AppShell } from "@/components/layout/shell";
import { ReadButton } from "@/components/read-aloud";
import {
  CATEGORY_LABELS,
  WING_LABELS,
  type LabWing,
  type ProductCategory,
} from "@/lib/lab/products";
import { useProductLab } from "@/lib/lab/store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

export const Route = createFileRoute("/products")({ component: ProductsPage });

const CATEGORIES = Object.keys(CATEGORY_LABELS) as ProductCategory[];
const WINGS: LabWing[] = ["sheath", "test", "research"];

function ProductsPage() {
  const products = useProductLab((s) => s.products);
  const tests = useProductLab((s) => s.tests);
  const addProduct = useProductLab((s) => s.addProduct);
  const deleteProduct = useProductLab((s) => s.deleteProduct);
  const seedDemoIfEmpty = useProductLab((s) => s.seedDemoIfEmpty);
  const ensureQejc = useProductLab((s) => s.ensureQejc);

  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [category, setCategory] = useState<ProductCategory>("sheath-enclosure");
  const [wing, setWing] = useState<LabWing>("sheath");
  const [materials, setMaterials] = useState("");
  const [targetUse, setTargetUse] = useState("");
  const [description, setDescription] = useState("");
  const [mfgNotes, setMfgNotes] = useState("");

  useEffect(() => {
    seedDemoIfEmpty();
    ensureQejc();
  }, [seedDemoIfEmpty, ensureQejc]);

  const create = () => {
    if (!name.trim()) {
      toast.error("Product name is required");
      return;
    }
    const id = addProduct({
      name,
      sku,
      category,
      wing,
      description,
      materials: materials.split(",").map((s) => s.trim()).filter(Boolean),
      targetUse,
      manufacturerNotes: mfgNotes,
    });
    setName("");
    setSku("");
    setMaterials("");
    setTargetUse("");
    setDescription("");
    setMfgNotes("");
    toast.success("Product registered — run tests in the Test Bay");
    return id;
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <header className="space-y-2">
          <Badge variant="accent">Same building · Product registry</Badge>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">Products</h1>
          <p className="max-w-2xl text-sm leading-relaxed text-fg-muted md:text-base">
            Register what you want made. Sheath Lab and Test Bay share this list — separate wings,
            one building. QEJC is from scratch — no vendor, no molder packet.
          </p>
        </header>

        <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Register product</CardTitle>
              <CardDescription>
                Name it, pick the wing, list materials. Then open Test Bay and run the full gate.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-fg-muted" htmlFor="pname">
                  Name
                </label>
                <Input
                  id="pname"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Wrist cable sheath"
                  className="min-h-11"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-fg-muted" htmlFor="psku">
                    SKU
                  </label>
                  <Input
                    id="psku"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    placeholder="SH-001"
                    className="min-h-11"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-fg-muted" htmlFor="pmats">
                    Materials (comma-separated)
                  </label>
                  <Input
                    id="pmats"
                    value={materials}
                    onChange={(e) => setMaterials(e.target.value)}
                    placeholder="TPU 90A, POM"
                    className="min-h-11"
                  />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-fg-muted" htmlFor="pcat">
                    Category
                  </label>
                  <select
                    id="pcat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ProductCategory)}
                    className="flex h-11 w-full rounded-[var(--radius-sm)] border border-border bg-bg-elevated px-3 text-sm"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {CATEGORY_LABELS[c]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-fg-muted" htmlFor="pwing">
                    Home wing
                  </label>
                  <select
                    id="pwing"
                    value={wing}
                    onChange={(e) => setWing(e.target.value as LabWing)}
                    className="flex h-11 w-full rounded-[var(--radius-sm)] border border-border bg-bg-elevated px-3 text-sm"
                  >
                    {WINGS.map((w) => (
                      <option key={w} value={w}>
                        {WING_LABELS[w]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-fg-muted" htmlFor="puse">
                  Target use
                </label>
                <Input
                  id="puse"
                  value={targetUse}
                  onChange={(e) => setTargetUse(e.target.value)}
                  placeholder="What duty does this see?"
                  className="min-h-11"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-fg-muted" htmlFor="pdesc">
                  Description
                </label>
                <Textarea
                  id="pdesc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="min-h-[88px]"
                  placeholder="What is it, what must not fail…"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-fg-muted" htmlFor="pmfg">
                  Notes for manufacturer
                </label>
                <Textarea
                  id="pmfg"
                  value={mfgNotes}
                  onChange={(e) => setMfgNotes(e.target.value)}
                  className="min-h-[72px]"
                  placeholder="Process preferences, cosmetics, packaging…"
                />
              </div>
              <Button type="button" className="min-h-11 w-full sm:w-auto" onClick={create}>
                <Plus className="h-4 w-4" aria-hidden />
                Register product
              </Button>
            </CardContent>
          </Card>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold tracking-tight">Registry</h2>
              <Button asChild variant="secondary" size="sm">
                <Link to="/tests">
                  <ClipboardCheck className="h-3.5 w-3.5" aria-hidden />
                  Open Test Bay
                </Link>
              </Button>
            </div>
            {products.length === 0 && (
              <Card>
                <CardContent className="p-6 text-sm text-fg-muted">
                  No products yet. Register one or load the demo set by refreshing.
                </CardContent>
              </Card>
            )}
            {products.map((p) => {
              const n = tests.filter((t) => t.productId === p.id).length;
              const speech = `${p.name}. SKU ${p.sku || "none"}. ${CATEGORY_LABELS[p.category]}. Wing ${WING_LABELS[p.wing]}. Materials ${p.materials.join(", ") || "unspecified"}. ${p.description}`;
              return (
                <Card key={p.id}>
                  <CardHeader className="pb-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1">
                        <CardTitle className="text-sm">{p.name}</CardTitle>
                        <CardDescription>
                          {p.sku || "No SKU"} · {n} test report{n === 1 ? "" : "s"}
                        </CardDescription>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <Badge variant="default">{CATEGORY_LABELS[p.category]}</Badge>
                        <Badge variant="accent">{WING_LABELS[p.wing]}</Badge>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-sm leading-relaxed text-fg-muted">
                      {p.description || "No description"}
                    </p>
                    <p className="text-xs text-fg-subtle">
                      Materials: {p.materials.join(", ") || "—"} · Use: {p.targetUse || "—"}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <ReadButton text={speech} label={p.name} actionLabel="Speak" />
                      <Button asChild variant="secondary" size="sm" className="min-h-10">
                        <Link to="/tests" search={{ product: p.id }}>
                          Run tests
                        </Link>
                      </Button>
                      <Button asChild variant="outline" size="sm" className="min-h-10">
                        <Link to="/handoff" search={{ product: p.id }}>
                          MFG packet
                        </Link>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="min-h-10 text-danger"
                        onClick={() => {
                          deleteProduct(p.id);
                          toast.success("Product removed");
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden />
                        Delete
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
