import { create } from "zustand";
import { persist } from "zustand/middleware";
import { isQejc, QEJC_BATTERY, QEJC_SPEC } from "./qejc";
import {
  DEFAULT_TEST_BATTERY,
  runOfflineProductTest,
  type LabWing,
  type Product,
  type ProductCategory,
  type TestKind,
  type TestResult,
} from "./products";

function uid() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

const DEMO_SKUS = new Set(["SH-WRIST-01", "GP-SOFT-02", "GR-POM-14"]);

function isDemoTrash(p: Product) {
  return DEMO_SKUS.has(p.sku);
}

interface ProductLabState {
  products: Product[];
  tests: TestResult[];
  vaultReady: boolean;
  addProduct: (input: {
    name: string;
    sku?: string;
    category: ProductCategory;
    wing: LabWing;
    description?: string;
    materials?: string[];
    targetUse?: string;
    manufacturerNotes?: string;
  }) => string;
  updateProduct: (id: string, patch: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  runTest: (input: {
    productId: string;
    kind: TestKind;
    title?: string;
    focus?: string;
  }) => TestResult | null;
  runBattery: (productId: string) => TestResult[];
  fileTest: (result: TestResult) => void;
  testsForProduct: (productId: string) => TestResult[];
  seedDemoIfEmpty: () => void;
  purgeDemoTrash: () => void;
  purgeProbeNoise: () => void;
  ensureQejc: () => { productId: string; created: boolean; tests: TestResult[] };
  hydrateFromVault: (data: { products: Product[]; tests: TestResult[] }) => void;
}

export const useProductLab = create<ProductLabState>()(
  persist(
    (set, get) => ({
      products: [],
      tests: [],
      vaultReady: false,

      hydrateFromVault: ({ products, tests }) => {
        const local = get();
        const useServerProducts =
          products.length > 0 || local.products.length === 0;
        const useServerTests = tests.length > 0 || local.tests.length === 0;
        set({
          products: useServerProducts ? (products as Product[]) : local.products,
          tests: useServerTests ? (tests as TestResult[]) : local.tests,
          vaultReady: true,
        });
        get().purgeDemoTrash();
        get().purgeProbeNoise();
        get().ensureQejc();
      },

      addProduct: (input) => {
        const id = uid();
        const now = Date.now();
        const product: Product = {
          id,
          name: input.name.trim() || "Untitled product",
          sku: (input.sku ?? "").trim(),
          category: input.category,
          wing: input.wing,
          description: (input.description ?? "").trim(),
          materials: (input.materials ?? []).map((m) => m.trim()).filter(Boolean),
          targetUse: (input.targetUse ?? "").trim(),
          manufacturerNotes: (input.manufacturerNotes ?? "").trim(),
          createdAt: now,
          updatedAt: now,
        };
        set((s) => ({ products: [product, ...s.products].slice(0, 80) }));
        return id;
      },

      updateProduct: (id, patch) => {
        set((s) => ({
          products: s.products.map((p) =>
            p.id === id ? { ...p, ...patch, id: p.id, updatedAt: Date.now() } : p,
          ),
        }));
      },

      deleteProduct: (id) => {
        set((s) => ({
          products: s.products.filter((p) => p.id !== id),
          tests: s.tests.filter((t) => t.productId !== id),
        }));
      },

      runTest: ({ productId, kind, title, focus }) => {
        const product = get().products.find((p) => p.id === productId);
        if (!product) return null;
        const base = runOfflineProductTest({
          product,
          kind,
          title: title ?? `${kind} gate — ${product.name}`,
          focus,
        });
        const result: TestResult = {
          ...base,
          id: uid(),
          createdAt: Date.now(),
        };
        set((s) => ({ tests: [result, ...s.tests].slice(0, 200) }));
        return result;
      },

      fileTest: (result) => {
        set((s) => ({ tests: [result, ...s.tests].slice(0, 200) }));
      },

      runBattery: (productId) => {
        const product = get().products.find((p) => p.id === productId);
        if (!product) return [];
        const steps = isQejc(product) ? QEJC_BATTERY : DEFAULT_TEST_BATTERY;
        const created: TestResult[] = [];
        for (const step of steps) {
          const r = get().runTest({
            productId,
            kind: step.kind,
            title: `${step.title} — ${product.name}`,
          });
          if (r) created.push(r);
        }
        if (!isQejc(product) && (product.category === "sheath-enclosure" || product.category === "cable-harness")) {
          const r = get().runTest({
            productId,
            kind: "electrical",
            title: `Cable/EMI interface — ${product.name}`,
          });
          if (r) created.push(r);
        }
        return created;
      },

      deleteTest: (id) => set((s) => ({ tests: s.tests.filter((t) => t.id !== id) })),

      testsForProduct: (productId) =>
        get()
          .tests.filter((t) => t.productId === productId)
          .sort((a, b) => b.createdAt - a.createdAt),

      seedDemoIfEmpty: () => {
        get().purgeDemoTrash();
        get().purgeProbeNoise();
        if (get().products.some((p) => isQejc(p))) return;
        get().ensureQejc();
      },

      purgeDemoTrash: () => {
        set((s) => {
          const keep = s.products.filter((p) => !isDemoTrash(p));
          const keepIds = new Set(keep.map((p) => p.id));
          return {
            products: keep,
            tests: s.tests.filter((t) => keepIds.has(t.productId)),
          };
        });
      },

      purgeProbeNoise: () => {
        set((s) => ({
          tests: s.tests.filter(
            (t) =>
              !t.title.startsWith("Probe") &&
              t.leadExpertName !== "Probe" &&
              !t.leadExpertName.startsWith("Probe /"),
          ),
        }));
      },

      ensureQejc: () => {
        const existing = get().products.find((p) => isQejc(p));
        if (existing) {
          const mine = get().tests.filter((t) => t.productId === existing.id);
          return { productId: existing.id, created: false, tests: mine };
        }
        const productId = get().addProduct({
          name: QEJC_SPEC.name,
          sku: QEJC_SPEC.sku,
          category: QEJC_SPEC.category,
          wing: QEJC_SPEC.wing,
          description: QEJC_SPEC.description,
          materials: QEJC_SPEC.materials,
          targetUse: QEJC_SPEC.targetUse,
          manufacturerNotes: QEJC_SPEC.manufacturerNotes,
        });
        return { productId, created: true, tests: [] };
      },
    }),
    { name: "aether-product-lab-v1" },
  ),
);
