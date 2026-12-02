import { metadataForRoute } from "@/lib/route-metadata";

export const generateMetadata = metadataForRoute("/pricing/aiot");

export default function AiotPricingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
