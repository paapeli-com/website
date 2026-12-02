import { useQuery } from "@tanstack/react-query";
import { deviceService, type DeviceResponse } from "@paapeli/api";

/* The API counts pages from 1 (0 reads as 1) and caps a page at 100. */
const PAGE_SIZE = 100;
const MAX_PAGES = 20;

/** Every device of a product. Its key starts like the device list's, so
    creating or deleting a device refreshes it too. */
export function useAllDevices(workspaceId: string, productKey: string) {
  return useQuery({
    queryKey: ["tenantDevices", workspaceId, productKey, "all"],
    queryFn: async () => {
      const all: DeviceResponse[] = [];
      for (let page = 1; page <= MAX_PAGES; page++) {
        const res = await deviceService.getTenantDevices(workspaceId, productKey, page, PAGE_SIZE);
        all.push(...res.data);
        if (res.data.length === 0 || all.length >= res.totalElements) break;
      }
      return all;
    },
    enabled: !!workspaceId && !!productKey,
  });
}
