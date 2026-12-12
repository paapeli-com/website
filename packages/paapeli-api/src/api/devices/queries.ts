import { useQuery } from '@tanstack/react-query';
import { deviceService } from './devices';

/**
 * How often a device's online state is read again while the page is open.
 * Without it the state shown was the one at page load: a device that came
 * online showed offline until a reload or a return to the tab.
 */
const DEVICE_STATE_REFRESH_MS = 15_000;

export function useGetDeviceByIdQuery(
    workspaceId: string,
    productKey: string,
    deviceId: string,
    enabled = true,
) {
    return useQuery({
        queryKey: ['device', workspaceId, productKey, deviceId],
        queryFn: () => deviceService.getDeviceById(workspaceId, productKey, deviceId),
        enabled: enabled && !!workspaceId && !!productKey && !!deviceId,
        refetchInterval: DEVICE_STATE_REFRESH_MS,
    });
}

export function useGetDeviceActivitiesQuery(
    workspaceId: string,
    productKey: string,
    deviceId: string,
    page: number,
    size: number,
    enabled = true,
) {
    return useQuery({
        queryKey: ['deviceActivities', workspaceId, productKey, deviceId, page, size],
        queryFn: () =>
            deviceService.getDeviceActivities(workspaceId, productKey, deviceId, page, size),
        enabled: enabled && !!workspaceId && !!productKey && !!deviceId,
    });
}

export function useGetTenantDevicesQuery(
    workspaceId: string,
    productKey: string,
    page: number,
    size: number,
    enabled = true,
) {
    return useQuery({
        queryKey: ['tenantDevices', workspaceId, productKey, page, size],
        queryFn: () => deviceService.getTenantDevices(workspaceId, productKey, page, size),
        enabled: enabled && !!workspaceId && !!productKey,
        refetchInterval: DEVICE_STATE_REFRESH_MS,
    });
}

export function useGetAssetDevicesQuery(
    workspaceId: string,
    productKey: string,
    assetId: string,
    page: number,
    size: number,
    enabled = true,
) {
    return useQuery({
        queryKey: ['assetDevices', workspaceId, productKey, assetId, page, size],
        queryFn: () =>
            deviceService.getAssetDevices(workspaceId, productKey, assetId, page, size),
        enabled: enabled && !!workspaceId && !!productKey && !!assetId,
        refetchInterval: DEVICE_STATE_REFRESH_MS,
    });
}
