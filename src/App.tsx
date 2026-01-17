import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { MaintenanceMode } from "@/components/MaintenanceMode";
import { AuthProvider } from "@/hooks/useAuth";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { ENV } from "@/config/env";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import Auth from "./pages/Auth";
import CHWDashboard from "./pages/CHWDashboard";
import ChronicCare from "./pages/ChronicCare";
import ReminderDashboard from "./pages/ReminderDashboard";

// Configure QueryClient with production-ready defaults
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: ENV.PERFORMANCE.CACHE_TTL * 1000,
      retry: ENV.IS_PROD ? 3 : 1,
      refetchOnWindowFocus: ENV.IS_PROD,
    },
    mutations: {
      retry: ENV.IS_PROD ? 2 : 0,
    },
  },
});

const App = () => {
  // Show maintenance mode if enabled
  if (ENV.FEATURES.MAINTENANCE_MODE) {
    return <MaintenanceMode />;
  }

  return (
    <ErrorBoundary componentName="App">
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/auth" element={<Auth />} />
                <Route 
                  path="/chw-dashboard" 
                  element={
                    <ProtectedRoute requiredRole="health_worker">
                      <CHWDashboard />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/chronic-care" 
                  element={
                    <ProtectedRoute>
                      <ChronicCare />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/reminders" 
                  element={
                    <ProtectedRoute>
                      <ReminderDashboard />
                    </ProtectedRoute>
                  } 
                />
                {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </BrowserRouter>
          </TooltipProvider>
        </AuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
};

export default App;
