import { Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { setApiAuthToken, setApiBaseUrl } from "@paapeli/api";
import { getToken } from "@paapeli/brand/session";
import { solutionPath, productKeyFor } from "@paapeli/brand/config";
import { BrandProvider } from "@/shell/BrandProvider";
import { Layout } from "@/shell/Layout";
import { WorkspaceProvider } from "@/features/cloud-management/contexts/WorkspaceContext";
import { RequireAuth } from "@/shell/RequireAuth";
import { OPEN_CLOUD_SERVER, PAAPELI_API_BASE_URL, SHOW_IAAS, SHOW_UNRELEASED_PRODUCTS } from "@/shared/config";
import { isRTLLanguage, useAppLanguage } from "@/shared/i18n/appLanguage";
import { Feature } from "./Feature";
import {
  aiInferenceRoutes,
  cloudManagementRoutes,
  cloudServerRoutes,
  factoryRoutes,
  homeRoutes,
  sharedDashboardPage as SharedDashboardPage,
  trackRoutes,
} from "./features";

const queryClient = new QueryClient();

/* One app, one bundle graph, one API client. Login is a real page navigation
   (not client-side routing), so by the time this module evaluates the shared
   session — if any — is already in localStorage; a one-shot read here carries
   the bearer token on every request the panel makes.

   This used to have to be repeated inside each remote's own entry, because
   every remote bundled its own copy of @paapeli/api. Now there is exactly one
   copy, configured exactly once, here. */
setApiBaseUrl(PAAPELI_API_BASE_URL);
setApiAuthToken(getToken());

/* The one toaster, for every feature's toasts (shared/lib/toast draws each
   card). It sits at the bottom corner the text starts from: right in English,
   left in Persian and Arabic. */
function AppToaster() {
  const rtl = isRTLLanguage(useAppLanguage());
  return <Toaster position={rtl ? "bottom-left" : "bottom-right"} dir={rtl ? "rtl" : "ltr"} gap={10} />;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrandProvider>
        <BrowserRouter>
          <AppToaster />
          <Routes>
            {/* A dashboard opened through a share link. Outside RequireAuth
                and the shell on purpose: its visitor has no account. */}
            <Route
              path="/share/d/:token"
              element={
                <Suspense fallback={null}>
                  <SharedDashboardPage />
                </Suspense>
              }
            />
            <Route
              path="/"
              element={
                <RequireAuth>
                  <WorkspaceProvider><Layout /></WorkspaceProvider>
                </RequireAuth>
              }
            >
              {/* The root lands on Home, not inside a product. It is also
                  where signing in ends up whenever the login page carried a
                  redirect of "/" — which is every sign-in that started from
                  the bare domain, since goToLogin() puts the current path in
                  the query and LoginPage's own default never gets a say. */}
              <Route index element={<Navigate to="/Home" replace />} />
              <Route path="AIoT" element={<Navigate to={`${solutionPath("SmartFactory")}/`} replace />} />

              {/* The account's front door — every product on the account, and
                  where signing in lands. Not scoped to a workspace product, so
                  no productKey: it has to render before any is subscribed. */}
              <Route path="Home/*" element={<Feature name="Home" routes={homeRoutes} />} />

              {/* Each feature is one lazily-imported chunk (see ./features.ts).
                  React Router hands it the "*" splat, so the feature owns every
                  path below its mount — exactly the boundary the remotes had,
                  minus the runtime fetch that could fail. */}
              <Route
                path="AIoT/SmartFactory/*"
                element={
                  <Feature key="SmartFactory" name="Smart Infrastructure" productKey={productKeyFor("SmartFactory")} routes={factoryRoutes} />
                }
              />
              {/* Smart Greenhouse is drawn with Smart Factory's pages over
                  its own workspace product (see features/factory/lib/product.ts).
                  The key keeps React from carrying one solution's page state
                  into the other when switching between them. */}
              <Route
                path="AIoT/SmartGreenhouse/*"
                element={
                  <Feature
                    key="SmartGreenhouse"
                    name="Smart Greenhouse"
                    productKey={productKeyFor("SmartGreenhouse")}
                    routes={factoryRoutes}
                  />
                }
              />
              <Route
                path="AIoT/GPSTracking/*"
                element={<Feature name="Fleet Management" productKey={productKeyFor("GPSTracking")} routes={trackRoutes} />}
              />
              {/* AI Infra's first product. Opening it subscribes the
                  workspace to aiInference, the gateway product API keys are
                  granted for, like opening any other product. Staging only
                  until it launches; on production the path falls through to
                  the catch-all like any unknown link. */}
              {SHOW_UNRELEASED_PRODUCTS && (
                <Route
                  path="AIInfra/AIInference/*"
                  element={<Feature name="AI Inference" productKey="aiInference" routes={aiInferenceRoutes} />}
                />
              )}
              {/* IaaS's first product. Opens where OPEN_CLOUD_SERVER says
                  (staging); production lists it as coming soon with no
                  route. No productKey for the same reason as above. */}
              {SHOW_IAAS && OPEN_CLOUD_SERVER && (
                <Route
                  path="IaaS/CloudServer/*"
                  element={<Feature name="Cloud Server" routes={cloudServerRoutes} />}
                />
              )}

              {/* Independent of any AIoT product/solution — workspace/account
                  administration, reached from a product's sidebar footer. */}
              <Route
                path="CloudManagement/*"
                element={<Feature name="Cloud Management" routes={cloudManagementRoutes} />}
              />

              {/* Any other/unknown path (e.g. a stale link, or "/login" reached
                  client-side rather than as a page navigation) — bounce home
                  instead of rendering a blank page. */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </BrandProvider>
    </QueryClientProvider>
  );
}
