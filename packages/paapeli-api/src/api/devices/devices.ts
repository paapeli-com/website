import napiHttpHandler from '../napiHttpHandler';
import { PageResponse, PaapeliMessage } from '../type';

export type DeviceCredentialType =
    | 'ACCESS_TOKEN'
    | 'X509_CERTIFICATE'
    | 'MQTT_BASIC'
    | 'LWM2M_CREDENTIALS';

export type DeviceActivityType =
    | 'DEVICE_REGISTERED'
    | 'DEVICE_UPDATED'
    | 'DEVICE_ASSIGNED'
    | 'DEVICE_UNASSIGNED'
    | 'DEVICE_DELETED'
    | 'DEVICE_ACTIVATED'
    | 'DEVICE_INACTIVATED'
    | 'COMMAND_SENT'
    | 'COMMAND_SUCCEEDED'
    | 'COMMAND_FAILED'
    | 'ALARM_TRIGGERED'
    | 'ALARM_ACKNOWLEDGED'
    | 'ALARM_CLEARED'
    | 'ALARM_DELETED'
    | 'FIRMWARE_UPDATE_STARTED'
    | 'FIRMWARE_UPDATED'
    | 'FIRMWARE_UPDATE_FAILED';

export type DeviceActivityActorType = 'USER' | 'DEVICE' | 'RULE_ENGINE' | 'SYSTEM';

export interface EditDeviceRequest {
    id: string;
    name: string;
    label?: string;
    description?: string;
}

export interface EditDeviceResponse {
    id: string;
    name: string;
    label: string;
    type: string;
    description: string;
}

export interface CreateDeviceRequest {
    /** Display label of the device. */
    label?: string;
    /**
     * Device-type key from the product's device-type catalog, e.g. "zx909" —
     * see `productDeviceTypesService.getProductDeviceTypes`. The catalog entry
     * carries the provisioning profile, so there is no profile field here.
     */
    type: string;
    /** Unique device name, such as the tracker IMEI. */
    name: string;
    /**
     * Tracker IMEI. Sent ahead of backend support — the endpoint currently
     * ignores it.
     */
    imei?: string;
    description?: string;
    /** Whether this device acts as a gateway. */
    isGateway?: boolean;
    credentialType: DeviceCredentialType;
    /**
     * Required for X509_CERTIFICATE, MQTT_BASIC, LWM2M_CREDENTIALS.
     * Not required for ACCESS_TOKEN (backend auto-generates it).
     */
    credentialValue?: string;
    /** Paapeli workspace-product asset ID the device is assigned to. */
    assetId: string;
}

export interface CreateDeviceResponse {
    id: string;
    name: string;
    label: string;
    type: string;
    credentialType: DeviceCredentialType;
}

export interface DeviceResponse {
    id: string;
    name: string;
    /** Tracker IMEI. Not returned yet — the backend doesn't store it. */
    imei?: string;
    type: string;
    /** The panel stores the device's tags here, comma-separated. */
    label: string;
    /** Not returned by the list/get endpoints yet; only the edit response has it. */
    description?: string;
    protocol: string;
    active: boolean;
    assetId: string;
    createdAt: string;
    updatedAt: string;
}

export interface DeviceActivityResponse {
    id: string;
    type: DeviceActivityType;
    description: string;
    actorType: DeviceActivityActorType;
    actorName: string;
    occurredAt: string;
    details: string;
}

/** One row of a bulk import. Every device gets an access token generated for it. */
export interface BulkImportDeviceRow {
    name: string;
    type: string;
    label?: string | null;
    description?: string | null;
    assetId: string;
}

/** Limits the gateway enforces on a bulk import. */
export const BULK_IMPORT_MAX_ROWS = 200;
export const BULK_IMPORT_WINDOW_MINUTES = 15;

export interface BulkImportResultRow {
    /** 1-based position of the row in the request. */
    row: number;
    name: string;
    status: "CREATED" | "FAILED";
    deviceId?: string | null;
    /** Returned only in this response; it is not shown again. */
    accessToken?: string | null;
    error?: string | null;
}

export interface BulkImportResponse {
    importId: string;
    requested: number;
    created: number;
    failed: number;
    results: BulkImportResultRow[];
}

export const deviceService = {
    async bulkCreateDevices(
        workspaceId: string,
        productKey: string,
        devices: BulkImportDeviceRow[],
    ): Promise<BulkImportResponse> {
        const { data } = await napiHttpHandler.post<BulkImportResponse>(
            `/api/v1/aiot/devices/${workspaceId}/${productKey}/bulk`,
            { devices },
        );
        return data;
    },
    async editDevice(
        workspaceId: string,
        productKey: string,
        req: EditDeviceRequest,
    ): Promise<EditDeviceResponse> {
        const { data } = await napiHttpHandler.put<EditDeviceResponse>(
            `/api/v1/aiot/devices/${workspaceId}/${productKey}`,
            req,
        );
        return data;
    },
    async createDevice(
        workspaceId: string,
        productKey: string,
        req: CreateDeviceRequest,
    ): Promise<CreateDeviceResponse> {
        const { data } = await napiHttpHandler.post<CreateDeviceResponse>(
            `/api/v1/aiot/devices/${workspaceId}/${productKey}`,
            req,
        );
        return data;
    },
    async getDeviceById(
        workspaceId: string,
        productKey: string,
        deviceId: string,
    ): Promise<DeviceResponse> {
        const { data } = await napiHttpHandler.get<DeviceResponse>(
            `/api/v1/aiot/devices/${workspaceId}/${productKey}/device/${deviceId}`,
        );
        return data;
    },
    async deleteDevice(
        workspaceId: string,
        productKey: string,
        deviceId: string,
    ): Promise<PaapeliMessage> {
        const { data } = await napiHttpHandler.del<PaapeliMessage>(
            `/api/v1/aiot/devices/${workspaceId}/${productKey}/device/${deviceId}`,
        );
        return data;
    },
    async getDeviceActivities(
        workspaceId: string,
        productKey: string,
        deviceId: string,
        page: number,
        size: number,
    ): Promise<PageResponse<DeviceActivityResponse>> {
        const { data } = await napiHttpHandler.get<
            PageResponse<DeviceActivityResponse>
        >(`/api/v1/aiot/devices/${workspaceId}/${productKey}/activities/${deviceId}`, {
            page,
            size,
        });
        return data;
    },
    async getTenantDevices(
        workspaceId: string,
        productKey: string,
        page: number,
        size: number,
    ): Promise<PageResponse<DeviceResponse>> {
        const { data } = await napiHttpHandler.get<PageResponse<DeviceResponse>>(
            `/api/v1/aiot/devices/${workspaceId}/${productKey}/tenant`,
            { page, size },
        );
        return data;
    },
    async getAssetDevices(
        workspaceId: string,
        productKey: string,
        assetId: string,
        page: number,
        size: number,
    ): Promise<PageResponse<DeviceResponse>> {
        const { data } = await napiHttpHandler.get<PageResponse<DeviceResponse>>(
            `/api/v1/aiot/devices/${workspaceId}/${productKey}/asset/${assetId}`,
            { page, size },
        );
        return data;
    },
};


export interface DeviceCountFilters {
    deviceTypeId?: string;
    assetId?: string;
    includeDescendants?: boolean;
    active?: boolean;
}

/** How many devices the workspace product has, optionally narrowed by type, asset and state. */
export async function countDevices(
    workspaceId: string,
    productKey: string,
    filters: DeviceCountFilters = {},
): Promise<number> {
    const { data } = await napiHttpHandler.get<{ count: number }>(
        `/api/v1/aiot/devices/${workspaceId}/${productKey}/count`,
        { ...filters },
    );
    return data.count;
}

/** A device as GET /devices/{ws}/{pk}/query lists it. */
export interface QueriedDevice {
    deviceId: string;
    name: string;
    label?: string | null;
    deviceTypeId: string;
    assetId?: string | null;
    active?: boolean | null;
}

export interface DeviceQueryFilters {
    deviceTypeId: string;
    assetId?: string;
    /** Only meaningful with an assetId. */
    includeDescendants?: boolean;
}

/** The devices of one type, optionally under an asset; one-based pages, size 1-100. */
export async function queryDevices(
    workspaceId: string,
    productKey: string,
    filters: DeviceQueryFilters,
    page = 1,
    size = 100,
): Promise<PageResponse<QueriedDevice>> {
    const { data } = await napiHttpHandler.get<PageResponse<QueriedDevice>>(
        `/api/v1/aiot/devices/${workspaceId}/${productKey}/query`,
        { ...filters, page, size },
    );
    return data;
}
