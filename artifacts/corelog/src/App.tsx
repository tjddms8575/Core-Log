import React from 'react';
import { Shell } from '@/components/layout/Shell';
import { Dashboard } from '@/pages/Dashboard';
import { Members } from '@/pages/Members';
import { MemberDetail } from '@/pages/MemberDetail';
import { Schedule } from '@/pages/Schedule';
import { Sequences } from '@/pages/Sequences';
import { SequenceDetail } from '@/pages/SequenceDetail';
import { Pay } from '@/pages/Pay';
import { Portfolio } from '@/pages/Portfolio';
import { Resume } from '@/pages/Resume';
import { Workshops } from '@/pages/Workshops';
import { WorkshopDetail } from '@/pages/WorkshopDetail';
import { Route, Switch, Router as WouterRouter } from 'wouter';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/schedule" component={Schedule} />
      <Route path="/members" component={Members} />
      <Route path="/members/:id" component={MemberDetail} />
      <Route path="/sequences" component={Sequences} />
      <Route path="/sequences/:id" component={SequenceDetail} />
      <Route path="/workshops" component={Workshops} />
      <Route path="/workshops/:id" component={WorkshopDetail} />
      <Route path="/pay" component={Pay} />
      <Route path="/portfolio" component={Portfolio} />
      <Route path="/resume" component={Resume} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
