import { ArrowLeftRight, Brush, Building2, Cloud, Code2, Coins, FileText, Gauge, Home, Key, Package, Receipt, Shield, Users, Wallet } from "lucide-react";
import type { NavItem, NavSection } from "./types";

const base = "/CloudManagement";
const p = (path: string) => `${base}${path}`;

/* What used to sit here and no longer does: a "Products" group holding a
   single row that left for the product's own nav (the header's product
   switcher already does that), plus "Dashboard", "Help" and "Settings"
   rows that had no page behind them.

   "Organisation" consolidates what used to be four separate "Workspace"
   nav rows (Settings/Members/Invitations/Roles) into the design's single
   tabbed page — see src/features/cloud-management/pages/Members.tsx.
   "Workspaces" is a new row, not in the design doc: switching/creating the
   workspace itself and its product subscriptions (@paapeli/api's
   workspaces endpoints) is a separate concern from administering the one
   you're already in — see pages/Workspaces.tsx. */
const items: NavItem[] = [
  { title: "Overview", icon: Home, path: p("/overview") },
  { title: "Workspaces", icon: Building2, path: p("/workspaces") },
  { title: "Subscriptions", icon: Package, path: p("/subscriptions") },
  {
    title: "Financial Management",
    icon: Receipt,
    defaultOpen: true,
    children: [
      { title: "Wallet", icon: Coins, path: p("/wallet") },
      { title: "Billing & Invoices", icon: FileText, path: p("/billing") },
      { title: "Transactions", icon: ArrowLeftRight, path: p("/transactions") },
    ],
  },
  { title: "Usage & Quotas", icon: Gauge, path: p("/usage") },
  { title: "Payment Methods", icon: Wallet, path: p("/payment-methods") },
  { title: "Members", icon: Users, path: p("/members") },
  { title: "Access & API Keys", icon: Key, path: p("/access-keys") },
  { title: "White Label", icon: Brush, path: p("/white-label") },
  { title: "Security", icon: Shield, path: p("/security") },
];

/* The same three rows every product pins to the bottom of its sidebar, so
   the block does not vanish when you step into Cloud Management. Members is
   Organisation here, which is where this product keeps them, and the Cloud
   Management row stays lit for the whole area rather than only its front
   page — it says where you are. */
const footerItems: NavItem[] = [
  { title: "Dev Center & Help", icon: Code2, href: "https://docs.paapeli.com/" },
  { title: "Cloud Management", icon: Cloud, path: base, activeOnPrefix: true },
];

export const cloudManagementNav: NavSection = { title: "Cloud Management", icon: Cloud, items, footerItems };
