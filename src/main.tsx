import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { initErrorMonitoring } from "./lib/errorMonitoring";
import { reportWebVitals, preloadCriticalResources } from "./lib/performance";
import { ENV } from "./config/env";

// Initialize error monitoring before rendering
initErrorMonitoring();

// Preload critical resources
preloadCriticalResources();

// Log app info in development
if (ENV.IS_DEV) {
  console.info(`[${ENV.APP_NAME}] v${ENV.APP_VERSION} - ${ENV.ENVIRONMENT}`);
  console.info('[Config]', {
    features: ENV.FEATURES,
    supabaseConfigured: !!ENV.SUPABASE_URL,
  });
}

// Render app
const container = document.getElementById("root");
if (!container) {
  throw new Error("Root element not found");
}

const root = createRoot(container);
root.render(<App />);

// Report web vitals after hydration
if (ENV.IS_PROD) {
  // Delay web vitals reporting to not block main thread
  requestIdleCallback?.(() => reportWebVitals()) || 
    setTimeout(reportWebVitals, 2000);
}
