import { Outlet } from "react-router-dom";
import { useLanguage } from "@/features/track/i18n/LanguageContext";

/* Header/sidebar/idle-watch now live in the host shell (apps/panel/host) —
   this remote only renders its routed page content.

   data-uniform-type keeps every page at the Tailwind steps it is written in,
   the same scale as the Smart Infrastructure Dashboards and Devices pages.
   Without it Persian and Arabic fall through to the marketing type scale and
   read a size larger than English (see index.css). */
export function AppShell() {
  const { isRTL } = useLanguage();
  return (
    <div data-uniform-type dir={isRTL ? "rtl" : "ltr"} className="h-full overflow-y-auto">
      <Outlet />
    </div>
  );
}
