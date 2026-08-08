import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  type BeingId,
  type EngineHealth,
  type EngineId,
  type ImageStyle,
  type LogLine,
  type Project,
  type StoryboardShot,
  type StudioAsset,
  type StudioBay,
  type VoiceDimensions,
  DEFAULT_VOICE_DIMS,
  ENGINE_CATALOG,
} from "./types";
import {
  fetchMeshHealth,
  type MeshEngine,
  type StudioProHealth,
} from "./bridge";
import { DEFAULT_CONNECTION, type ConnectionProfile } from "./connection";

function uid(prefix = "id") {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
}

function blankShot(partial?: Partial<StoryboardShot>): StoryboardShot {
  const now = Date.now();
  return {
    id: uid("shot"),
    title: partial?.title ?? "New shot",
    prompt: partial?.prompt ?? "",
    duration: partial?.duration ?? 3,
    imageUrl: partial?.imageUrl,
    audioUrl: partial?.audioUrl,
    liked: partial?.liked ?? false,
    status: partial?.status ?? "empty",
    notes: partial?.notes ?? "",
    style: partial?.style ?? "steampunk",
    createdAt: now,
    updatedAt: now,
  };
}

function blankProject(name?: string): Project {
  return {
    id: uid("proj"),
    name: name ?? "Untitled Production",
    mission: "Dignity. Connection. Protection. Freedom.",
    createdAt: Date.now(),
    updatedAt: Date.now(),
    assetIds: [],
    storyboard: [
      blankShot({
        title: "Shot 1 · Open",
        prompt: "Opening frame — set the world, warm light, invite the viewer in",
      }),
      blankShot({
        title: "Shot 2 · Heart",
        prompt: "The emotional center — connection, face or symbol of care",
      }),
      blankShot({
        title: "Shot 3 · Resolve",
        prompt: "Closing beat — hope, dignity, clear call forward",
      }),
    ],
    pipeline: [
      { id: uid("step"), engine: "voice", label: "Cast voice", status: "idle" },
      { id: uid("step"), engine: "sound", label: "Score & tone", status: "idle" },
      { id: uid("step"), engine: "image", label: "Generate frames", status: "idle" },
      { id: uid("step"), engine: "video", label: "Assemble cut", status: "idle" },
    ],
  };
}

function withProject(s: StudioState, project: Project): Partial<StudioState> {
  return {
    project,
    projects: s.projects.map((p) => (p.id === project.id ? project : p)),
  };
}

interface StudioState {
  bay: StudioBay;
  setBay: (bay: StudioBay) => void;

  engines: EngineHealth[];
  meshOnline: number;
  lastHealthAt: number | null;
  /** CHRISTMAN_STUDIO_PRO probe from last refresh */
  studioPro: StudioProHealth | null;
  connection: ConnectionProfile;
  setConnection: (partial: Partial<ConnectionProfile>) => void;
  setEngineStatus: (id: EngineId, status: EngineHealth["status"], detail?: string) => void;
  applyMesh: (mesh: MeshEngine[]) => void;
  refreshHealth: () => Promise<void>;

  projects: Project[];
  projectId: string | null;
  project: Project | null;
  ensureProject: (name?: string) => Project;
  createProject: (name?: string) => Project;
  switchProject: (id: string) => void;
  renameProject: (name: string) => void;
  deleteProject: (id: string) => void;

  assets: StudioAsset[];
  addAsset: (
    asset: Omit<StudioAsset, "id" | "createdAt" | "logs"> & { logs?: LogLine[] },
  ) => StudioAsset;
  removeAsset: (id: string) => void;
  appendLog: (assetId: string, line: Omit<LogLine, "t">) => void;

  activeBeing: BeingId;
  setBeing: (b: BeingId) => void;

  voiceDims: VoiceDimensions;
  setVoiceDims: (partial: Partial<VoiceDimensions>) => void;

  selectedAssetId: string | null;
  selectAsset: (id: string | null) => void;

  selectedShotId: string | null;
  selectShot: (id: string | null) => void;
  addShot: (partial?: Partial<StoryboardShot>, afterId?: string) => StoryboardShot;
  updateShot: (id: string, partial: Partial<StoryboardShot>) => void;
  removeShot: (id: string) => void;
  moveShot: (id: string, dir: -1 | 1) => void;
  reorderShot: (fromIndex: number, toIndex: number) => void;
  duplicateShot: (id: string) => void;
  splitShot: (id: string) => void;
  toggleLikeShot: (id: string) => void;
  loadStoryboard: (
    shots: Partial<StoryboardShot>[],
    opts?: { replace?: boolean; projectName?: string },
  ) => void;

  activity: LogLine[];
  pushActivity: (line: Omit<LogLine, "t">) => void;

  clearAll: () => void;
  exportPackage: () => string;
}

function projectFromList(projects: Project[], id: string | null): Project | null {
  if (!id) return null;
  return projects.find((p) => p.id === id) ?? null;
}

function ensureBoard(p: Project): Project {
  if (Array.isArray(p.storyboard)) return p;
  return { ...p, storyboard: blankProject(p.name).storyboard };
}

export const useStudio = create<StudioState>()(
  persist(
    (set, get) => ({
      bay: "sheath",
      setBay: (bay) => set({ bay }),

      engines: ENGINE_CATALOG,
      meshOnline: 0,
      lastHealthAt: null,
      studioPro: null,
      connection: {
        ...DEFAULT_CONNECTION,
      },
      setConnection: (partial) =>
        set((s) => ({
          connection: {
            ...DEFAULT_CONNECTION,
            ...s.connection,
            ...partial,
          },
        })),
      setEngineStatus: (id, status, detail) =>
        set((s) => ({
          engines: s.engines.map((e) =>
            e.id === id ? { ...e, status, detail: detail ?? e.detail } : e,
          ),
        })),
      applyMesh: (mesh) =>
        set((s) => {
          const byId = new Map(mesh.map((m) => [m.id, m]));
          const engines = s.engines.map((e) => {
            const m = byId.get(e.id);
            if (!m) return e;
            const status: EngineHealth["status"] =
              m.mode === "online" ? "online" : m.mode === "offline" ? "offline" : "preview";
            return {
              ...e,
              status,
              detail: m.detail,
            };
          });
          return {
            engines,
            meshOnline: mesh.filter((m) => m.mode === "online").length,
            lastHealthAt: Date.now(),
          };
        }),
      refreshHealth: async () => {
        try {
          const health = await fetchMeshHealth(get().connection);
          get().applyMesh(health.engines as MeshEngine[]);
          set({ studioPro: health.studioPro ?? null });
          const pro = health.studioPro;
          get().pushActivity({
            k: pro?.online ? "ok" : health.online > 0 ? "ok" : "sys",
            s: pro
              ? pro.online
                ? `Studio Pro online · ${pro.detail}`
                : `Studio Pro offline · ${pro.detail}`
              : health.online > 0
                ? `Engine APIs live · ${health.online}`
                : `Engines preview · open Studio Pro for full production deck`,
          });
        } catch {
          get().pushActivity({ k: "warn", s: "Mesh health probe failed" });
        }
      },

      projects: [],
      projectId: null,
      project: null,
      ensureProject: (name) => {
        const cur = get().project;
        if (cur) {
          if (name && name !== cur.name) {
            const next = { ...cur, name, updatedAt: Date.now() };
            set((s) => ({
              ...withProject(
                {
                  ...s,
                  projects: s.projects.some((p) => p.id === next.id)
                    ? s.projects
                    : [...s.projects, next],
                },
                next,
              ),
              projectId: next.id,
              project: next,
              projects: s.projects.some((p) => p.id === next.id)
                ? s.projects.map((p) => (p.id === next.id ? next : p))
                : [...s.projects, next],
            }));
            return next;
          }
          return ensureBoard(cur);
        }
        const p = blankProject(name);
        set((s) => ({
          project: p,
          projectId: p.id,
          projects: [...s.projects, p],
        }));
        return p;
      },
      createProject: (name) => {
        const p = blankProject(name);
        set((s) => ({
          project: p,
          projectId: p.id,
          projects: [...s.projects, p],
        }));
        return p;
      },
      switchProject: (id) => {
        const p = projectFromList(get().projects, id);
        if (!p) return;
        set({ projectId: id, project: ensureBoard(p) });
      },
      renameProject: (name) => {
        const cur = get().project;
        if (!cur) return;
        const next = { ...cur, name, updatedAt: Date.now() };
        set((s) => ({
          project: next,
          projects: s.projects.map((p) => (p.id === next.id ? next : p)),
        }));
      },
      deleteProject: (id) => {
        set((s) => {
          const projects = s.projects.filter((p) => p.id !== id);
          const projectId = s.projectId === id ? (projects[0]?.id ?? null) : s.projectId;
          return {
            projects,
            projectId,
            project: projectFromList(projects, projectId),
          };
        });
      },

      assets: [],
      addAsset: (asset) => {
        const a: StudioAsset = {
          ...asset,
          id: uid("asset"),
          createdAt: Date.now(),
          logs: asset.logs ?? [],
        };
        set((s) => {
          const project = s.project
            ? {
                ...s.project,
                assetIds: [a.id, ...s.project.assetIds],
                updatedAt: Date.now(),
              }
            : s.project;
          return {
            assets: [a, ...s.assets],
            selectedAssetId: a.id,
            ...(project
              ? {
                  project,
                  projects: s.projects.map((p) => (p.id === project.id ? project : p)),
                }
              : {}),
          };
        });
        return a;
      },
      removeAsset: (id) =>
        set((s) => ({
          assets: s.assets.filter((a) => a.id !== id),
          selectedAssetId: s.selectedAssetId === id ? null : s.selectedAssetId,
          project: s.project
            ? {
                ...s.project,
                assetIds: s.project.assetIds.filter((x) => x !== id),
              }
            : null,
          projects: s.projects.map((p) =>
            s.project && p.id === s.project.id
              ? { ...p, assetIds: p.assetIds.filter((x) => x !== id) }
              : p,
          ),
        })),
      appendLog: (assetId, line) =>
        set((s) => ({
          assets: s.assets.map((a) =>
            a.id === assetId
              ? { ...a, logs: [...a.logs, { ...line, t: Date.now() }] }
              : a,
          ),
        })),

      activeBeing: "derek",
      setBeing: (b) => set({ activeBeing: b }),

      voiceDims: DEFAULT_VOICE_DIMS,
      setVoiceDims: (partial) =>
        set((s) => ({ voiceDims: { ...s.voiceDims, ...partial } })),

      selectedAssetId: null,
      selectAsset: (id) => set({ selectedAssetId: id }),

      selectedShotId: null,
      selectShot: (id) => set({ selectedShotId: id }),
      addShot: (partial, afterId) => {
        const shot = blankShot(partial);
        set((s) => {
          if (!s.project) return s;
          const board = ensureBoard(s.project).storyboard;
          let storyboard: StoryboardShot[];
          if (afterId) {
            const i = board.findIndex((x) => x.id === afterId);
            storyboard =
              i >= 0
                ? [...board.slice(0, i + 1), shot, ...board.slice(i + 1)]
                : [...board, shot];
          } else {
            storyboard = [...board, shot];
          }
          const project = { ...s.project, storyboard, updatedAt: Date.now() };
          return {
            ...withProject(s, project),
            project,
            projects: s.projects.map((p) => (p.id === project.id ? project : p)),
            selectedShotId: shot.id,
          };
        });
        return shot;
      },
      updateShot: (id, partial) =>
        set((s) => {
          if (!s.project) return s;
          const board = ensureBoard(s.project).storyboard.map((sh) =>
            sh.id === id ? { ...sh, ...partial, updatedAt: Date.now() } : sh,
          );
          const project = { ...s.project, storyboard: board, updatedAt: Date.now() };
          return {
            project,
            projects: s.projects.map((p) => (p.id === project.id ? project : p)),
          };
        }),
      removeShot: (id) =>
        set((s) => {
          if (!s.project) return s;
          const board = ensureBoard(s.project).storyboard.filter((sh) => sh.id !== id);
          const project = { ...s.project, storyboard: board, updatedAt: Date.now() };
          return {
            project,
            projects: s.projects.map((p) => (p.id === project.id ? project : p)),
            selectedShotId: s.selectedShotId === id ? null : s.selectedShotId,
          };
        }),
      moveShot: (id, dir) =>
        set((s) => {
          if (!s.project) return s;
          const board = [...ensureBoard(s.project).storyboard];
          const i = board.findIndex((sh) => sh.id === id);
          const j = i + dir;
          if (i < 0 || j < 0 || j >= board.length) return s;
          const tmp = board[i]!;
          board[i] = board[j]!;
          board[j] = tmp;
          const project = { ...s.project, storyboard: board, updatedAt: Date.now() };
          return {
            project,
            projects: s.projects.map((p) => (p.id === project.id ? project : p)),
          };
        }),
      reorderShot: (fromIndex, toIndex) =>
        set((s) => {
          if (!s.project) return s;
          const board = [...ensureBoard(s.project).storyboard];
          if (
            fromIndex < 0 ||
            toIndex < 0 ||
            fromIndex >= board.length ||
            toIndex >= board.length
          )
            return s;
          const [item] = board.splice(fromIndex, 1);
          board.splice(toIndex, 0, item!);
          const project = { ...s.project, storyboard: board, updatedAt: Date.now() };
          return {
            project,
            projects: s.projects.map((p) => (p.id === project.id ? project : p)),
          };
        }),
      duplicateShot: (id) => {
        const s = get();
        if (!s.project) return;
        const board = ensureBoard(s.project).storyboard;
        const src = board.find((sh) => sh.id === id);
        if (!src) return;
        get().addShot(
          {
            title: `${src.title} (copy)`,
            prompt: src.prompt,
            duration: src.duration,
            imageUrl: src.imageUrl,
            audioUrl: src.audioUrl,
            liked: src.liked,
            status: src.status,
            notes: src.notes,
            style: src.style,
          },
          id,
        );
      },
      splitShot: (id) => {
        const s = get();
        if (!s.project) return;
        const src = ensureBoard(s.project).storyboard.find((sh) => sh.id === id);
        if (!src) return;
        const half = Math.max(0.5, src.duration / 2);
        get().updateShot(id, { duration: half });
        get().addShot(
          {
            title: `${src.title} · B`,
            prompt: src.prompt,
            duration: half,
            imageUrl: src.imageUrl,
            audioUrl: src.audioUrl,
            liked: false,
            status: src.status,
            notes: src.notes,
            style: src.style,
          },
          id,
        );
      },
      toggleLikeShot: (id) => {
        const s = get();
        if (!s.project) return;
        const src = ensureBoard(s.project).storyboard.find((sh) => sh.id === id);
        if (!src) return;
        get().updateShot(id, { liked: !src.liked });
      },
      loadStoryboard: (shots, opts) => {
        const name = opts?.projectName;
        let project = get().project;
        if (!project) project = get().ensureProject(name ?? "Storyboard");
        else if (name) get().renameProject(name);
        project = get().project!;
        const now = Date.now();
        const storyboard = shots.map((partial) =>
          blankShot({
            ...partial,
            status: partial.status ?? (partial.imageUrl ? "ready" : "empty"),
          }),
        );
        const next = {
          ...project,
          name: name ?? project.name,
          storyboard,
          updatedAt: now,
        };
        set((s) => ({
          project: next,
          projectId: next.id,
          projects: s.projects.some((p) => p.id === next.id)
            ? s.projects.map((p) => (p.id === next.id ? next : p))
            : [...s.projects, next],
          selectedShotId: storyboard[0]?.id ?? null,
        }));
      },

      activity: [],
      pushActivity: (line) =>
        set((s) => ({
          activity: [{ ...line, t: Date.now() }, ...s.activity].slice(0, 80),
        })),

      clearAll: () =>
        set({
          assets: [],
          selectedAssetId: null,
          activity: [],
        }),

      exportPackage: () => {
        const s = get();
        const pack = {
          version: 3,
          exportedAt: new Date().toISOString(),
          project: s.project,
          storyboard: s.project ? ensureBoard(s.project).storyboard : [],
          being: s.activeBeing,
          voiceDims: s.voiceDims,
          assets: s.assets
            .filter((a) => !s.project || s.project.assetIds.includes(a.id))
            .map((a) => ({
              id: a.id,
              kind: a.kind,
              title: a.title,
              engine: a.engine,
              being: a.being,
              meta: a.meta,
              source: a.source,
              createdAt: a.createdAt,
              hasPreview: Boolean(a.previewUrl),
              hasAudio: Boolean(a.audioUrl),
              previewUrl: a.previewUrl,
              audioUrl: a.audioUrl,
            })),
          engines: s.engines.map((e) => ({
            id: e.id,
            name: e.name,
            status: e.status,
            github: e.github,
            port: e.port,
          })),
          mission: s.project?.mission ?? "Dignity. Connection. Protection. Freedom.",
        };
        return JSON.stringify(pack, null, 2);
      },
    }),
    {
      name: "christman-production-studio-v4",
      version: 4,
      migrate: (persisted) => {
        const s = (persisted ?? {}) as Record<string, unknown>;
        const conn = {
          ...DEFAULT_CONNECTION,
          ...((s.connection as ConnectionProfile | undefined) ?? {}),
        };
        return { ...s, bay: "sheath", connection: conn };
      },
      partialize: (s) => ({
        projects: s.projects,
        projectId: s.projectId,
        project: s.project,
        assets: s.assets,
        activeBeing: s.activeBeing,
        voiceDims: s.voiceDims,
        bay: s.bay,
        connection: { ...DEFAULT_CONNECTION, ...s.connection },
        selectedShotId: s.selectedShotId,
      }),
    },
  ),
);
