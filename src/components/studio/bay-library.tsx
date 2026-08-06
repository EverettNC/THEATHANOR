import { useStudio } from "@/lib/studio/store";
import { downloadDataUrl } from "@/lib/utils";
import { toast } from "sonner";
import { Download, Package, Trash2 } from "lucide-react";
import { formatTime } from "@/lib/utils";
import { Badge, GhostButton, Label, Panel, SectionTitle } from "./ui-bits";

export function BayLibrary() {
  const assets = useStudio((s) => s.assets);
  const removeAsset = useStudio((s) => s.removeAsset);
  const selectAsset = useStudio((s) => s.selectAsset);
  const selectedAssetId = useStudio((s) => s.selectedAssetId);
  const clearAll = useStudio((s) => s.clearAll);
  const exportPackage = useStudio((s) => s.exportPackage);
  const project = useStudio((s) => s.project);
  const selected = assets.find((a) => a.id === selectedAssetId) ?? assets[0];

  const doExport = () => {
    const json = exportPackage();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(project?.name || "christman-pack").replace(/\s+/g, "-").toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Package exported");
  };

  return (
    <div>
      <SectionTitle
        eyebrow="Asset Library · Production Vault"
        title="Production Vault"
        subtitle="Every take from Voice, Sound, Image, and Video — review, download, or package for export."
        right={
          <div className="flex flex-wrap gap-2">
            {assets.length > 0 ? (
              <>
                <GhostButton onClick={doExport}>
                  <Package className="size-4" /> Export pack
                </GhostButton>
                <GhostButton
                  onClick={() => {
                    clearAll();
                    toast.message("Studio cleared");
                  }}
                >
                  Clear
                </GhostButton>
              </>
            ) : null}
          </div>
        }
      />

      {assets.length === 0 ? (
        <Panel className="py-16 text-center text-fg-3">
          No assets yet. Run a bay or the full pipeline to fill the vault.
        </Panel>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
          <div className="space-y-2">
            {assets.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => selectAsset(a.id)}
                className={`flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left transition ${
                  selected?.id === a.id
                    ? "border-teal/50 bg-panel-2"
                    : "border-line bg-panel hover:bg-panel-2"
                }`}
              >
                <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-md border border-line bg-void">
                  {a.previewUrl ? (
                    <img src={a.previewUrl} alt="" className="size-full object-cover" />
                  ) : (
                    <span className="font-mono text-[10px] uppercase text-teal">{a.kind}</span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold text-fg">{a.title}</div>
                  <div className="font-mono text-[11px] text-fg-3">
                    {a.kind} · {a.engine} · {formatTime(a.createdAt)}
                  </div>
                  <div className="mt-1">
                    <Badge tone={a.source === "local_engine" ? "green" : "amber"}>
                      {a.source === "studio_preview" ? "Studio Engine" : "LIFE2 live"}
                    </Badge>
                  </div>
                </div>
              </button>
            ))}
          </div>

          {selected ? (
            <Panel>
              <div className="mb-3 flex items-start justify-between gap-3">
                <div>
                  <Label>Selected</Label>
                  <div className="font-display text-lg font-bold text-fg">{selected.title}</div>
                  <div className="font-mono text-[11px] text-fg-3">
                    {selected.kind} · {selected.engine}
                  </div>
                </div>
                <GhostButton onClick={() => removeAsset(selected.id)}>
                  <Trash2 className="size-4" />
                </GhostButton>
              </div>
              {selected.previewUrl ? (
                <img
                  src={selected.previewUrl}
                  alt=""
                  className="mb-4 max-h-80 w-full rounded-lg border border-line object-contain"
                />
              ) : null}
              {selected.audioUrl ? (
                <audio controls src={selected.audioUrl} className="mb-4 w-full" />
              ) : null}
              <div className="surface-inset p-3 font-mono text-[11px] text-fg-3">
                {Object.entries(selected.meta).map(([k, v]) => (
                  <div key={k}>
                    <span className="text-muted">{k}</span>: {String(v)}
                  </div>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {selected.previewUrl ? (
                  <GhostButton
                    onClick={() =>
                      downloadDataUrl(
                        selected.previewUrl!,
                        `${selected.kind}-${selected.id}.png`,
                      )
                    }
                  >
                    <Download className="size-4" /> Download media
                  </GhostButton>
                ) : null}
                {selected.audioUrl ? (
                  <GhostButton
                    onClick={() =>
                      downloadDataUrl(selected.audioUrl!, `${selected.kind}-${selected.id}.wav`)
                    }
                  >
                    <Download className="size-4" /> Download audio
                  </GhostButton>
                ) : null}
              </div>
            </Panel>
          ) : null}
        </div>
      )}
    </div>
  );
}
