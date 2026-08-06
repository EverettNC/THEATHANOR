/** Client-side connection profile for LIFE2 + engine mesh */

export interface ConnectionProfile {
  /** Where the engines live on Everett's machine (storage root) */
  life2Path: string;
  /** HTTP base for ChristmanImageEngine */
  cieUrl: string;
  /** HTTP base for ChristmanVideoEngine */
  cveUrl: string;
  /** Optional notes */
  notes: string;
}

export const DEFAULT_CONNECTION: ConnectionProfile = {
  life2Path: "/Volumes/LIFE2",
  cieUrl: "http://127.0.0.1:8619",
  cveUrl: "http://127.0.0.1:8618",
  notes:
    "LIFE2 is remote storage for the four engines. The studio talks to engines over HTTP when their APIs are running.",
};

/**
 * Preferred local roots. Christman-Sound canon is GitHub
 * https://github.com/EverettNC/Christman-Sound.git — home checkout first,
 * then monorepo engines/, then LIFE2 storage.
 */
export const LIFE2_ENGINE_PATHS = {
  voice: "/Volumes/LIFE2/Voice_Creation_Center",
  /** Prefer /Users/EverettN/Christman-Sound (git remote) over LIFE2 copy */
  sound: "/Users/EverettN/Christman-Sound",
  soundLife2: "/Volumes/LIFE2/Christman-Sound",
  image: "/Volumes/LIFE2/ChristmanImageEngine",
  video: "/Volumes/LIFE2/ChristmanVideoEngine",
} as const;
