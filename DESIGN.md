# Customer Panel Design Principles

These references guide UI changes in `apps/panel`. Use Smart Factory **Devices** for tables and list controls, and Smart Factory **Dashboard** for typography.

The baseline below was recorded on December 6, 2026 from panel source at `5be6cb1`. The links point to the live pages; their rendered appearance was not verified. If a reference page changes, review the change before updating this baseline or applying it elsewhere.

## Tables and list controls

Reference: [Smart Factory · Devices](https://panel.paapeli.me/AIoT/SmartFactory/devices) · [Devices page source](apps/panel/src/features/factory/pages/panel/Devices.tsx)

- **Table and header:** Use a rounded, bordered table with a muted header background (`bg-muted/40`). Keep headers compact (`h-10`) and labels small, medium-weight, and muted (`text-xs font-medium text-muted-foreground`). Body cells use `text-sm` with `p-3` padding. Keep the column headers visible when there are no results; place the empty state in the table body.
- **Sorting:** Put the sort choice in the [list toolbar](apps/panel/src/features/factory/components/panel/ListToolbar.tsx). Devices offers name A–Z, name Z–A, last updated, and status. It defaults to most recently updated. The Updated header also has a chevron button for changing the date sort direction.
- **Filtering:** Group filters in the toolbar, show the number of active filters, and provide one control to clear them together. Devices filters by status, location, device type, and protocol. Changing or clearing a filter returns the list to the first page.
- **KPI cards:** Show the [KPI section](apps/panel/src/features/factory/components/panel/KpiSection.tsx) by default. A compact grid-and-chevron button collapses the entire section. When collapsed, leave the toggle available without reserving space for the cards. Remember visibility per page in the browser. Give the toggle a Show/Hide label and expose its expanded state with `aria-expanded`.

## Typography

Reference: [Smart Factory · Dashboard](https://panel.paapeli.me/AIoT/SmartFactory/dashboard) · [Dashboard page source](apps/panel/src/features/factory/pages/panel/Dashboard.tsx)

Inherit the [panel’s locale-aware font styles](apps/panel/src/index.css). The stylesheet defines Poppins, Vazirmatn, and Arabic-specific Tajawal rules. Use the same text hierarchy across locales:

| Text role | Dashboard reference style |
| --- | --- |
| Page title | `text-xl font-bold text-foreground` |
| Page description | `text-sm text-muted-foreground` |
| Section heading | `text-base font-semibold text-foreground` |
| Card title | `text-sm font-semibold text-foreground` |
| Card description and metadata | `text-xs text-muted-foreground` |
| Category and count badges | `font-normal`; use the badge treatment for emphasis |

## English capitalization

Use title case for English labels, titles, and button text: **Add Credit**, **Device Status**, **Hide KPI Cards**. Capitalize the first and last words and all major words. Keep short articles, conjunctions, and prepositions lowercase in the middle, as in **Back to Dashboard**. Preserve acronyms and product names as written.

Use sentence case for descriptions and help text. Other languages follow their own capitalization conventions.
