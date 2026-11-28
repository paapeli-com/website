/* The display name for each product key the gateway reports. One table, so
   the key list, its create dialog and Subscriptions never show a raw key
   such as "smartGreenhouse" or "aiInference". Names are English and go
   through the shell's t() like every other label. */
export const PRODUCT_NAMES: Record<string, string> = {
  smartFactory: "Smart Infrastructure",
  gpsTracking: "Fleet Management",
  smartGreenhouse: "Smart Greenhouse",
  aiInference: "AI Inference",
};

/** The gateway's key for AI Inference (V66 in the gateway's migrations). */
export const AI_INFERENCE_PRODUCT_KEY = "aiInference";

export const productName = (key: string) => PRODUCT_NAMES[key] ?? key;
