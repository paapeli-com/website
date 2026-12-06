/* Where a popup (select list, menu, popover, dialog) should be portalled.

   Radix portals into document.body by default. While an element is in
   fullscreen the browser paints only that element, so a popup on the body
   opens out of sight: a dashboard's time-range list, for instance, did
   nothing in fullscreen. Read at render time, so a popup opened in
   fullscreen goes inside the fullscreen element, and on the body otherwise. */
export const portalContainer = (): HTMLElement | undefined =>
  typeof document === "undefined" ? undefined : ((document.fullscreenElement as HTMLElement | null) ?? undefined);
