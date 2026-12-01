import { Component, type ReactNode } from "react";
import { isStaleChunkError, reloadForNewBuild } from "./staleBuild";

interface Props {
  name: string;
  children: ReactNode;
}

interface State {
  error: Error | null;
}

/* One feature throwing while it renders shouldn't blank the whole shell:
   show an inline message instead.

   A feature can also fail to *load*: each is a lazy chunk with a per-build
   name, and a tab open across a deploy asks for the old one, which is gone.
   That error reloads to the new build (see staleBuild.ts) instead of asking
   the user to refresh. */

/** The page's language, read from <html lang>: this boundary sits outside the i18n hooks. */
function message(name: string) {
  const lang = typeof document === "undefined" ? "en" : document.documentElement.lang;
  if (lang === "fa") return { text: `مشکلی در ${name} پیش آمد.`, retry: "تلاش دوباره" };
  if (lang === "ar") return { text: `حدث خطأ في ${name}.`, retry: "إعادة المحاولة" };
  return { text: `Something went wrong in ${name}.`, retry: "Try again" };
}
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    if (isStaleChunkError(error) && reloadForNewBuild()) return;
    console.error(`[panel] "${this.props.name}" crashed while rendering:`, error);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
          <p className="text-sm font-medium text-foreground">{message(this.props.name).text}</p>
          <button
            type="button"
            onClick={() => (isStaleChunkError(this.state.error) ? window.location.reload() : this.setState({ error: null }))}
            className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-90"
          >
            {message(this.props.name).retry}
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
