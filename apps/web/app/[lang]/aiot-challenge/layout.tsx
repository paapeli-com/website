import { metadataForRoute } from "@/lib/route-metadata";

export const generateMetadata = metadataForRoute("/aiot-challenge");

export default function AiotChallengeLayout({ children }: { children: React.ReactNode }) {
  return children;
}
