/* A tab left open across a deploy still holds the old build's file names. Each
   feature (Home, Factory, ...) is a separate chunk whose name changes with every
   build, so the first feature opened after a deploy fails to load: the old file
   is gone. That surfaced as "Something went wrong in Home" until a manual
   refresh. Reloading picks up the new build; it is done once per ten minutes so
   a chunk that is really broken cannot loop the page. */

const RELOADED_AT = "paapeli.staleBuildReloadAt";
const WINDOW_MS = 10 * 60 * 1000;

/** True for the errors a missing chunk produces in Chrome, Firefox and Safari. */
export function isStaleChunkError(error: unknown): boolean {
  const message = error instanceof Error ? `${error.name} ${error.message}` : String(error ?? "");
  return /dynamically imported module|Importing a module script failed|error loading dynamically imported module|ChunkLoadError|Unable to preload CSS/i.test(
    message,
  );
}

/** Reloads to the new build, unless that was already tried in the last ten minutes. Returns whether it reloads. */
export function reloadForNewBuild(): boolean {
  try {
    const last = Number(window.sessionStorage.getItem(RELOADED_AT) ?? 0);
    if (Date.now() - last < WINDOW_MS) return false;
    window.sessionStorage.setItem(RELOADED_AT, String(Date.now()));
  } catch {
    /* No storage: reload anyway; the browser's own cache rules stop a loop. */
  }
  window.location.reload();
  return true;
}

/** Vite reports a failed chunk preload as this event before the import rejects. */
export function watchForStaleBuild() {
  window.addEventListener("vite:preloadError", (event) => {
    if (reloadForNewBuild()) event.preventDefault();
  });
}
