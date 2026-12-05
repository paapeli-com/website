import { lazy, Suspense, useEffect, useRef, type ReactNode } from "react";
import { DataState } from "@/features/factory/components/DataState";
import { Routes, Route, Navigate } from "react-router-dom";
import { useCreateProductMutation } from "@paapeli/api";
import { TooltipProvider } from "@/features/factory/components/ui/tooltip";
import { LanguageProvider, useLanguage } from "@/features/factory/contexts/LanguageContext";
import { ProtectedRoute } from "@/features/factory/components/ProtectedRoute";
import { currentProductKey, currentSolution } from "@/features/factory/lib/product";
import { localizedPath } from "@/features/factory/lib/localizedPath";
import Index from "./pages/Index";
import Login from "./pages/Login";
import ForgotPassword from "./pages/ForgotPassword";
import AuthCallback from "./pages/AuthCallback";
import AuthError from "./pages/AuthError";
import GoogleSignup from "./pages/GoogleSignup";
import NotFound from "./pages/NotFound";
import Contact from "./pages/Contact";
import Status from "./pages/Status";
import RequestDemo from "./pages/RequestDemo";
import PanelNotFound from "./pages/panel/PanelNotFound";
import PanelHome from "./pages/panel/PanelHome";
import Dashboard from "./pages/panel/Dashboard";
import DashboardForm from "./pages/panel/DashboardForm";
import DashboardCanvas from "./pages/panel/DashboardCanvas";
import Devices from "./pages/panel/Devices";
import DeviceForm from "./pages/panel/DeviceForm";
import DeviceDetails from "./pages/panel/DeviceDetails";
import DeviceGroup from "./pages/panel/DeviceGroup";
import Gateways from "./pages/panel/Gateways";
import GatewayForm from "./pages/panel/GatewayForm";
import GatewayDetails from "./pages/panel/GatewayDetails";
import ConnectorForm from "./pages/panel/ConnectorForm";
import Alarms from "./pages/panel/Alarms";
import AlertRuleForm from "./pages/panel/AlertRuleForm";
import EscalationForm from "./pages/panel/EscalationForm";
import Locations from "./pages/panel/Locations";
import OTA from "./pages/panel/OTA";
import FirmwareForm from "./pages/panel/FirmwareForm";
import NotificationChannelForm from "./pages/panel/NotificationChannelForm";
import Pricing from "./pages/Pricing";
import AIoTPlatform from "./pages/products/AIoTPlatform";
import DDoSProtection from "./pages/products/DDoSProtection";
import EdgeComputing from "./pages/products/EdgeComputing";
import IntelligenceInsight from "./pages/products/IntelligenceInsight";
import OTAProduct from "./pages/products/OTA";
import SmartCities from "./pages/usecases/SmartCities";
import MakersDevelopers from "./pages/usecases/MakersDevelopers";
import OilGas from "./pages/usecases/OilGas";
import SmartAgriculture from "./pages/usecases/SmartAgriculture";
import SmartBuildings from "./pages/usecases/SmartBuildings";
import AIoTForecastFailures from "./pages/panel/AIoTForecastFailures";
import AIoTForecastDetails from "./pages/panel/AIoTForecastDetails";
import AIoTAnalyzeTrends from "./pages/panel/AIoTAnalyzeTrends";
import AIoTTrendDetails from "./pages/panel/AIoTTrendDetails";
import AIoTOpportunityDetails from "./pages/panel/AIoTOpportunityDetails";
import AIoTDetectAnomalies from "./pages/panel/AIoTDetectAnomalies";
import AIoTAnomalyDetails from "./pages/panel/AIoTAnomalyDetails";
import AIoTCoPilot from "./pages/panel/AIoTCoPilot";
import WorkOrders from "./pages/panel/WorkOrders";
import WorkOrderForm from "./pages/panel/WorkOrderForm";
import WorkOrderDetails from "./pages/panel/WorkOrderDetails";

/* Smart Factory, mounted at /AIoT/SmartFactory/*.

   This module is the feature's lazy chunk boundary (see src/app/features.ts).
   Auth, the API client, the query client and sonner's toaster are owned by the
   app shell now — when this was a Module Federation remote it had to set up
   its own copy of each, because it was a separate bundle. Its useToast hook
   now draws through the shell's one toast (shared/lib/toast), so it mounts no
   toaster of its own.

   `relative="path"` + ".." drops exactly one URL segment, so "/home" → the
   solution root and "/fa/home" → "/fa". An absolute "/" would instead resolve
   against the whole app root, and would drop the language too. */
/* Gateways are stored only in the browser until the gateway service exists
   (ThingsBoard gateways with remote connector settings). Their pages stay in
   the code, out of the menus, and a link to them lands on Devices. */
const GATEWAYS_ENABLED = false;
const DevicesRedirect = () => {
  const { language } = useLanguage();
  return <Navigate to={localizedPath("/devices", language)} replace />;
};
const DashboardsRedirect = () => {
  const { language } = useLanguage();
  return <Navigate to={localizedPath("/dashboard", language)} replace />;
};
const AlarmsRedirect = () => {
  const { language } = useLanguage();
  return <Navigate to={localizedPath("/alarms", language)} replace />;
};
const HomeRedirect = () => <Navigate to=".." relative="path" replace />;

/* A page only Smart Factory offers: its overview, OTA and failure forecasts
   are about machines on a production line. Smart Greenhouse sends the visitor
   to its greenhouses instead, until it has its own overview. */
const FactoryOnly = ({ children }: { children: ReactNode }) => {
  const { language } = useLanguage();
  if (currentSolution() === "SmartFactory") return <>{children}</>;
  return <Navigate to={localizedPath("/greenhouses", language)} replace />;
};

/* Smart Greenhouse's own pages (src/features/greenhouse): its greenhouses,
   crops and crop cycles. Loaded on first visit, so Smart Factory's chunk does
   not carry them; Smart Factory sends the visitor home. */
const Greenhouses = lazy(() => import("@/features/greenhouse/pages/Greenhouses"));
const GreenhouseDetail = lazy(() => import("@/features/greenhouse/pages/GreenhouseDetail"));
const GreenhouseNew = lazy(() => import("@/features/greenhouse/pages/GreenhouseNew"));
const CropCycleNew = lazy(() => import("@/features/greenhouse/pages/CropCycleNew"));
const Crops = lazy(() => import("@/features/greenhouse/pages/Crops"));
const CropProfileEditor = lazy(() => import("@/features/greenhouse/pages/CropProfileEditor"));
const CropCycles = lazy(() => import("@/features/greenhouse/pages/CropCycles"));
const GreenhouseInsights = lazy(() => import("@/features/greenhouse/pages/GreenhouseInsights"));
const GreenhouseWork = lazy(() => import("@/features/greenhouse/pages/GreenhouseWork"));

const GreenhouseOnly = ({ children }: { children: ReactNode }) => {
  const { language } = useLanguage();
  if (currentSolution() !== "SmartGreenhouse") return <Navigate to={localizedPath("/", language)} replace />;
  return <Suspense fallback={<DataState loading size="lg" />}>{children}</Suspense>;
};

export default function FactoryRoutes() {
  // Register this solution's product once per mount. Safe to no-op/409 on
  // repeat visits — the backend treats re-creation as idempotent — so we
  // don't surface errors from this to the user.
  const createProduct = useCreateProductMutation();
  const didCreateProduct = useRef(false);
  // useEffect(() => {
  //   if (didCreateProduct.current) return;
  //   didCreateProduct.current = true;
  //   createProduct.mutate({ productKey: currentProductKey(), name: "Smart Factory" });
  // }, []); // eslint-disable-line

  return (
    <LanguageProvider>
      <TooltipProvider>
        {/* data-panel-headings: headings keep the size they were written at
            in every language (see index.css). `contents` keeps this wrapper
            out of the layout. */}
        <div data-panel-headings className="contents">
        <Routes>
                      {/* Solution root shows the dashboard (clean /AIoT/SmartFactory URL). */}
                      <Route path="/" element={<ProtectedRoute><FactoryOnly><PanelHome /></FactoryOnly></ProtectedRoute>} />
                      <Route path="/:lang" element={<ProtectedRoute><FactoryOnly><PanelHome /></FactoryOnly></ProtectedRoute>} />
                      {/* Login is product-agnostic (host /login). These just bounce to
                          the dashboard, which is gated and sends you to /login if needed. */}
                      <Route path="/login" element={<Navigate to=".." replace />} />
                      <Route path="/:lang/login" element={<HomeRedirect />} />
                      <Route path="/forgot-password" element={<ForgotPassword />} />
                      <Route path="/:lang/forgot-password" element={<ForgotPassword />} />
                      <Route path="/auth/callback" element={<AuthCallback />} />
                      <Route path="/auth/error" element={<AuthError />} />
                      {/* The account's settings moved out of this product to
                          /Home/account-settings, where the rest of what belongs
                          to the person rather than the workspace lives. Both old
                          paths still land on it so saved links keep working. */}
                      <Route path="/account-settings" element={<Navigate to="/Home/account-settings" replace />} />
                      <Route path="/:lang/account-settings" element={<Navigate to="/Home/account-settings" replace />} />

                      <Route path="/google-signup" element={<GoogleSignup />} />
              
                      {/* Public Product Pages */}
                      <Route path="/pricing" element={<Pricing />} />
                      <Route path="/aiot-platform" element={<AIoTPlatform />} />
                      <Route path="/ddos-protection" element={<DDoSProtection />} />
                      <Route path="/edge-computing" element={<EdgeComputing />} />
                      <Route path="/intelligence-insight" element={<IntelligenceInsight />} />
                      <Route path="/ota" element={<OTAProduct />} />
                      {/* Localized Public Product Pages */}
                      <Route path="/:lang/pricing" element={<Pricing />} />
                      <Route path="/:lang/aiot-platform" element={<AIoTPlatform />} />
                      <Route path="/:lang/ddos-protection" element={<DDoSProtection />} />
                      <Route path="/:lang/edge-computing" element={<EdgeComputing />} />
                      <Route path="/:lang/intelligence-insight" element={<IntelligenceInsight />} />
                      <Route path="/:lang/ota" element={<OTAProduct />} />
              
                      {/* Use Cases Pages */}
                      <Route path="/smart-cities" element={<SmartCities />} />
                      <Route path="/makers-developers" element={<MakersDevelopers />} />
                      <Route path="/oil-gas" element={<OilGas />} />
                      <Route path="/smart-agriculture" element={<SmartAgriculture />} />
                      <Route path="/smart-buildings" element={<SmartBuildings />} />
                      {/* Localized Use Cases Pages */}
                      <Route path="/:lang/smart-cities" element={<SmartCities />} />
                      <Route path="/:lang/makers-developers" element={<MakersDevelopers />} />
                      <Route path="/:lang/oil-gas" element={<OilGas />} />
                      <Route path="/:lang/smart-agriculture" element={<SmartAgriculture />} />
                      <Route path="/:lang/smart-buildings" element={<SmartBuildings />} />
              
                      {/* Protected Panel Routes */}
                      {/* "/home" kept as an alias → redirects to the clean root URL. */}
                      <Route path="/home" element={<HomeRedirect />} />
                      <Route path="/:lang/home" element={<HomeRedirect />} />
                      {/* Links to pages that were retired still land somewhere real. */}
                      <Route path="/activities" element={<AlarmsRedirect />} />
                      <Route path="/:lang/activities" element={<AlarmsRedirect />} />
                      <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
                      <Route path="/:lang/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
                     <Route path="/dashboard/new" element={<ProtectedRoute><DashboardForm /></ProtectedRoute>} />
                     <Route path="/:lang/dashboard/new" element={<ProtectedRoute><DashboardForm /></ProtectedRoute>} />
                     <Route path="/dashboard/templates" element={<DashboardsRedirect />} />
                     <Route path="/:lang/dashboard/templates" element={<DashboardsRedirect />} />
                     <Route path="/dashboard/ai-managers" element={<DashboardsRedirect />} />
                     <Route path="/:lang/dashboard/ai-managers" element={<DashboardsRedirect />} />
                     <Route path="/dashboard/ai-executive" element={<DashboardsRedirect />} />
                     <Route path="/:lang/dashboard/ai-executive" element={<DashboardsRedirect />} />
                      <Route path="/dashboard/:id/edit" element={<ProtectedRoute><DashboardForm /></ProtectedRoute>} />
                      <Route path="/:lang/dashboard/:id/edit" element={<ProtectedRoute><DashboardForm /></ProtectedRoute>} />
                      <Route path="/dashboard/:id" element={<ProtectedRoute><DashboardCanvas /></ProtectedRoute>} />
                      <Route path="/:lang/dashboard/:id" element={<ProtectedRoute><DashboardCanvas /></ProtectedRoute>} />
                      <Route path="/devices" element={<ProtectedRoute><Devices /></ProtectedRoute>} />
                      <Route path="/:lang/devices" element={<ProtectedRoute><Devices /></ProtectedRoute>} />
                      <Route path="/devices/new" element={<ProtectedRoute><DeviceForm /></ProtectedRoute>} />
                      <Route path="/:lang/devices/new" element={<ProtectedRoute><DeviceForm /></ProtectedRoute>} />
                      <Route path="/devices/:deviceId" element={<ProtectedRoute><DeviceDetails /></ProtectedRoute>} />
                      <Route path="/:lang/devices/:deviceId" element={<ProtectedRoute><DeviceDetails /></ProtectedRoute>} />
                      <Route path="/devices/group" element={<ProtectedRoute><DeviceGroup /></ProtectedRoute>} />
                      <Route path="/:lang/devices/group" element={<ProtectedRoute><DeviceGroup /></ProtectedRoute>} />
                      <Route path="/devices/gateways" element={GATEWAYS_ENABLED ? <ProtectedRoute><Gateways /></ProtectedRoute> : <DevicesRedirect />} />
                      <Route path="/:lang/devices/gateways" element={GATEWAYS_ENABLED ? <ProtectedRoute><Gateways /></ProtectedRoute> : <DevicesRedirect />} />
                      <Route path="/devices/gateways/new" element={GATEWAYS_ENABLED ? <ProtectedRoute><GatewayForm /></ProtectedRoute> : <DevicesRedirect />} />
                      <Route path="/:lang/devices/gateways/new" element={GATEWAYS_ENABLED ? <ProtectedRoute><GatewayForm /></ProtectedRoute> : <DevicesRedirect />} />
                      <Route path="/devices/gateways/:gatewayId/connectors/new" element={GATEWAYS_ENABLED ? <ProtectedRoute><ConnectorForm /></ProtectedRoute> : <DevicesRedirect />} />
                      <Route path="/:lang/devices/gateways/:gatewayId/connectors/new" element={GATEWAYS_ENABLED ? <ProtectedRoute><ConnectorForm /></ProtectedRoute> : <DevicesRedirect />} />
                      <Route path="/devices/gateways/:gatewayId/connectors/:connectorId" element={GATEWAYS_ENABLED ? <ProtectedRoute><ConnectorForm /></ProtectedRoute> : <DevicesRedirect />} />
                      <Route path="/:lang/devices/gateways/:gatewayId/connectors/:connectorId" element={GATEWAYS_ENABLED ? <ProtectedRoute><ConnectorForm /></ProtectedRoute> : <DevicesRedirect />} />
                      <Route path="/devices/gateways/:gatewayId" element={GATEWAYS_ENABLED ? <ProtectedRoute><GatewayDetails /></ProtectedRoute> : <DevicesRedirect />} />
                      <Route path="/:lang/devices/gateways/:gatewayId" element={GATEWAYS_ENABLED ? <ProtectedRoute><GatewayDetails /></ProtectedRoute> : <DevicesRedirect />} />
                      <Route path="/alarms" element={<ProtectedRoute><Alarms /></ProtectedRoute>} />
                      <Route path="/:lang/alarms" element={<ProtectedRoute><Alarms /></ProtectedRoute>} />
                      <Route path="/alarms/rules/new" element={<ProtectedRoute><AlertRuleForm /></ProtectedRoute>} />
                      <Route path="/:lang/alarms/rules/new" element={<ProtectedRoute><AlertRuleForm /></ProtectedRoute>} />
                      <Route path="/alarms/rules/:alarmRuleId/edit" element={<ProtectedRoute><AlertRuleForm /></ProtectedRoute>} />
                      <Route path="/:lang/alarms/rules/:alarmRuleId/edit" element={<ProtectedRoute><AlertRuleForm /></ProtectedRoute>} />
                      <Route path="/alarms/channels/new" element={<ProtectedRoute><NotificationChannelForm /></ProtectedRoute>} />
                      <Route path="/:lang/alarms/channels/new" element={<ProtectedRoute><NotificationChannelForm /></ProtectedRoute>} />
                      <Route path="/alarms/channels/:channelId/edit" element={<ProtectedRoute><NotificationChannelForm /></ProtectedRoute>} />
                      <Route path="/:lang/alarms/channels/:channelId/edit" element={<ProtectedRoute><NotificationChannelForm /></ProtectedRoute>} />
                      <Route path="/alarms/escalation/new" element={<ProtectedRoute><EscalationForm /></ProtectedRoute>} />
                      <Route path="/:lang/alarms/escalation/new" element={<ProtectedRoute><EscalationForm /></ProtectedRoute>} />
                      <Route path="/alarms/escalation/:alarmRuleId/edit" element={<ProtectedRoute><EscalationForm /></ProtectedRoute>} />
                      <Route path="/:lang/alarms/escalation/:alarmRuleId/edit" element={<ProtectedRoute><EscalationForm /></ProtectedRoute>} />


                      <Route path="/greenhouses" element={<ProtectedRoute><GreenhouseOnly><Greenhouses /></GreenhouseOnly></ProtectedRoute>} />
                      <Route path="/:lang/greenhouses" element={<ProtectedRoute><GreenhouseOnly><Greenhouses /></GreenhouseOnly></ProtectedRoute>} />
                      <Route path="/greenhouses/new" element={<ProtectedRoute><GreenhouseOnly><GreenhouseNew /></GreenhouseOnly></ProtectedRoute>} />
                      <Route path="/:lang/greenhouses/new" element={<ProtectedRoute><GreenhouseOnly><GreenhouseNew /></GreenhouseOnly></ProtectedRoute>} />
                      <Route path="/greenhouses/:greenhouseId" element={<ProtectedRoute><GreenhouseOnly><GreenhouseDetail /></GreenhouseOnly></ProtectedRoute>} />
                      <Route path="/:lang/greenhouses/:greenhouseId" element={<ProtectedRoute><GreenhouseOnly><GreenhouseDetail /></GreenhouseOnly></ProtectedRoute>} />
                      <Route path="/crops" element={<ProtectedRoute><GreenhouseOnly><Crops /></GreenhouseOnly></ProtectedRoute>} />
                      <Route path="/:lang/crops" element={<ProtectedRoute><GreenhouseOnly><Crops /></GreenhouseOnly></ProtectedRoute>} />
                      <Route path="/crops/:cropId" element={<ProtectedRoute><GreenhouseOnly><CropProfileEditor /></GreenhouseOnly></ProtectedRoute>} />
                      <Route path="/:lang/crops/:cropId" element={<ProtectedRoute><GreenhouseOnly><CropProfileEditor /></GreenhouseOnly></ProtectedRoute>} />
                      <Route path="/crop-cycles/new" element={<ProtectedRoute><GreenhouseOnly><CropCycleNew /></GreenhouseOnly></ProtectedRoute>} />
                      <Route path="/:lang/crop-cycles/new" element={<ProtectedRoute><GreenhouseOnly><CropCycleNew /></GreenhouseOnly></ProtectedRoute>} />
                      <Route path="/crop-cycles" element={<ProtectedRoute><GreenhouseOnly><CropCycles /></GreenhouseOnly></ProtectedRoute>} />
                      <Route path="/:lang/crop-cycles" element={<ProtectedRoute><GreenhouseOnly><CropCycles /></GreenhouseOnly></ProtectedRoute>} />
                      <Route path="/aiot/insights" element={<ProtectedRoute><GreenhouseOnly><GreenhouseInsights /></GreenhouseOnly></ProtectedRoute>} />
                      <Route path="/:lang/aiot/insights" element={<ProtectedRoute><GreenhouseOnly><GreenhouseInsights /></GreenhouseOnly></ProtectedRoute>} />
                      <Route path="/greenhouse-work" element={<ProtectedRoute><GreenhouseOnly><GreenhouseWork /></GreenhouseOnly></ProtectedRoute>} />
                      <Route path="/:lang/greenhouse-work" element={<ProtectedRoute><GreenhouseOnly><GreenhouseWork /></GreenhouseOnly></ProtectedRoute>} />
                      <Route path="/locations" element={<ProtectedRoute><Locations /></ProtectedRoute>} />
                      <Route path="/:lang/locations" element={<ProtectedRoute><Locations /></ProtectedRoute>} />
                      <Route path="/firmware" element={<ProtectedRoute><FactoryOnly><OTA /></FactoryOnly></ProtectedRoute>} />
                      <Route path="/:lang/firmware" element={<ProtectedRoute><FactoryOnly><OTA /></FactoryOnly></ProtectedRoute>} />
                      <Route path="/firmware/new" element={<ProtectedRoute><FactoryOnly><FirmwareForm /></FactoryOnly></ProtectedRoute>} />
                      <Route path="/:lang/firmware/new" element={<ProtectedRoute><FactoryOnly><FirmwareForm /></FactoryOnly></ProtectedRoute>} />
                      <Route path="/firmware/:id/edit" element={<ProtectedRoute><FactoryOnly><FirmwareForm /></FactoryOnly></ProtectedRoute>} />
                      <Route path="/:lang/firmware/:id/edit" element={<ProtectedRoute><FactoryOnly><FirmwareForm /></FactoryOnly></ProtectedRoute>} />

                      <Route path="/members" element={<Navigate to="/CloudManagement/members" replace />} />
                      <Route path="/:lang/members" element={<Navigate to="/CloudManagement/members" replace />} />
                      <Route path="/members/invite" element={<Navigate to="/CloudManagement/members" replace />} />
                      <Route path="/:lang/members/invite" element={<Navigate to="/CloudManagement/members" replace />} />
              
                      {/* AIoT Routes */}
                      <Route path="/aiot/forecast-failures" element={<ProtectedRoute><FactoryOnly><AIoTForecastFailures /></FactoryOnly></ProtectedRoute>} />
                      <Route path="/:lang/aiot/forecast-failures" element={<ProtectedRoute><FactoryOnly><AIoTForecastFailures /></FactoryOnly></ProtectedRoute>} />
                      <Route path="/aiot/forecast-failures/:id" element={<ProtectedRoute><FactoryOnly><AIoTForecastDetails /></FactoryOnly></ProtectedRoute>} />
                      <Route path="/:lang/aiot/forecast-failures/:id" element={<ProtectedRoute><FactoryOnly><AIoTForecastDetails /></FactoryOnly></ProtectedRoute>} />
                      <Route path="/aiot/analyze-trends" element={<ProtectedRoute><AIoTAnalyzeTrends /></ProtectedRoute>} />
                      <Route path="/:lang/aiot/analyze-trends" element={<ProtectedRoute><AIoTAnalyzeTrends /></ProtectedRoute>} />
                      <Route path="/aiot/analyze-trends/opportunities/:id" element={<ProtectedRoute><AIoTOpportunityDetails /></ProtectedRoute>} />
                      <Route path="/:lang/aiot/analyze-trends/opportunities/:id" element={<ProtectedRoute><AIoTOpportunityDetails /></ProtectedRoute>} />
                      <Route path="/aiot/analyze-trends/:id" element={<ProtectedRoute><AIoTTrendDetails /></ProtectedRoute>} />
                      <Route path="/:lang/aiot/analyze-trends/:id" element={<ProtectedRoute><AIoTTrendDetails /></ProtectedRoute>} />
                      <Route path="/aiot/detect-anomalies" element={<ProtectedRoute><AIoTDetectAnomalies /></ProtectedRoute>} />
                      <Route path="/:lang/aiot/detect-anomalies" element={<ProtectedRoute><AIoTDetectAnomalies /></ProtectedRoute>} />
                      <Route path="/aiot/detect-anomalies/:id" element={<ProtectedRoute><AIoTAnomalyDetails /></ProtectedRoute>} />
                      <Route path="/:lang/aiot/detect-anomalies/:id" element={<ProtectedRoute><AIoTAnomalyDetails /></ProtectedRoute>} />
                      <Route path="/aiot/co-pilot" element={<ProtectedRoute><AIoTCoPilot /></ProtectedRoute>} />
                      <Route path="/:lang/aiot/co-pilot" element={<ProtectedRoute><AIoTCoPilot /></ProtectedRoute>} />

                      {/* Operations · Work Orders */}
                      <Route path="/work-orders" element={<ProtectedRoute><WorkOrders /></ProtectedRoute>} />
                      <Route path="/:lang/work-orders" element={<ProtectedRoute><WorkOrders /></ProtectedRoute>} />
                      <Route path="/work-orders/new" element={<ProtectedRoute><WorkOrderForm /></ProtectedRoute>} />
                      <Route path="/:lang/work-orders/new" element={<ProtectedRoute><WorkOrderForm /></ProtectedRoute>} />
                      <Route path="/work-orders/:id" element={<ProtectedRoute><WorkOrderDetails /></ProtectedRoute>} />
                      <Route path="/:lang/work-orders/:id" element={<ProtectedRoute><WorkOrderDetails /></ProtectedRoute>} />
                      <Route path="/work-orders/:id/edit" element={<ProtectedRoute><WorkOrderForm /></ProtectedRoute>} />
                      <Route path="/:lang/work-orders/:id/edit" element={<ProtectedRoute><WorkOrderForm /></ProtectedRoute>} />
              
                      {/* New Public Pages */}
                      <Route path="/contact" element={<Contact />} />
                      <Route path="/:lang/contact" element={<Contact />} />
                      <Route path="/status" element={<Status />} />
                      <Route path="/:lang/status" element={<Status />} />
                      <Route path="/request-demo" element={<RequestDemo />} />
                      <Route path="/:lang/request-demo" element={<RequestDemo />} />
              
                      {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                      <Route path="*" element={<NotFound />} />
                    </Routes>
        </div>
      </TooltipProvider>
    </LanguageProvider>
  );
}
