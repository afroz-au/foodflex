import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "./hooks/use-auth";
import OnboardingPage from "@/pages/onboarding";
import CustomerHomePage from "@/pages/customer-home";
import MenuPage from "@/pages/menu";
import VendorDashboardPage from "@/pages/vendor-dashboard";
import VendorSelectPage from "@/pages/vendor-select";
import OrderHistoryPage from "@/pages/order-history";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={OnboardingPage} />
      <Route path="/customer" component={CustomerHomePage} />
      <Route path="/menu/:restaurantId" component={MenuPage} />
      <Route path="/vendor-select" component={VendorSelectPage} />
      <Route path="/vendor/:restaurantId" component={VendorDashboardPage} />
      <Route path="/orders" component={OrderHistoryPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
