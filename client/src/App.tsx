import { Toaster } from "@/components/ui/sonner";
import { useState } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import LoadingScreen from "./components/LoadingScreen";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import Auth from "./pages/Auth";
import VerifyEmail from "./pages/VerifyEmail";
import Legal from "./pages/Legal";
import AdminPayments from "./pages/AdminPayments";
import BusinessSite from "./pages/BusinessSite";
import OwnerDashboard from "./pages/OwnerDashboard";
import { useParams } from "wouter";

function LegalRoute() {
  const { section } = useParams<{ section?: string }>();
  return <Legal section={section || "terms"} />;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={() => <BusinessSite page="home" />} />
      <Route path="/dashboard" component={Home} />
      <Route path="/features" component={() => <BusinessSite page="features" />} />
      <Route path="/pricing" component={() => <BusinessSite page="pricing" />} />
      <Route path="/updates" component={() => <BusinessSite page="updates" />} />
      <Route path="/events" component={() => <BusinessSite page="events" />} />
      <Route path="/help" component={() => <BusinessSite page="help" />} />
      <Route path="/about" component={() => <BusinessSite page="about" />} />
      <Route path="/testers" component={() => <BusinessSite page="testers" />} />
      <Route path="/auth" component={Auth} />
      <Route path="/verify-email" component={VerifyEmail} />
      <Route path="/legal/:section" component={LegalRoute} />
      <Route path="/admin/payments" component={AdminPayments} />
      <Route path="/owner" component={OwnerDashboard} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  const [isBooting, setIsBooting] = useState(true);
  if (isBooting) return <LoadingScreen onComplete={() => setIsBooting(false)} />;
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light" switchable>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
