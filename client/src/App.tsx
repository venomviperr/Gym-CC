import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import Challenges from "@/pages/challenges";
import Stats from "@/pages/stats";
import Workouts from "@/pages/workouts";
import DietPlans from "@/pages/diet-plans";
import MatchOrganizer from "@/pages/match-organizer";
import Leaderboards from "@/pages/leaderboards";
import MemberIds from "@/pages/member-ids";
import Settings from "@/pages/settings";
import Layout from "@/components/layout/sidebar";

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/challenges" component={Challenges} />
        <Route path="/stats" component={Stats} />
        <Route path="/workouts" component={Workouts} />
        <Route path="/diet-plans" component={DietPlans} />
        <Route path="/match-organizer" component={MatchOrganizer} />
        <Route path="/leaderboards" component={Leaderboards} />
        <Route path="/member-ids" component={MemberIds} />
        <Route path="/settings" component={Settings} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
