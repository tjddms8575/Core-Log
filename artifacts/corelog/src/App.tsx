import React from 'react';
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
import { PaymentSuccess } from '@/pages/PaymentSuccess';
import { PremiumGate } from '@/components/premium/PremiumGate';
import { PremiumProvider } from '@/context/PremiumContext';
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
      <Route path="/sequences">
        <PremiumGate featureName="시퀀스 라이브러리"><Sequences /></PremiumGate>
      </Route>
      <Route path="/sequences/:id">
        {(params) => (
          <PremiumGate featureName="시퀀스 라이브러리">
            <SequenceDetail params={params as { id: string }} />
          </PremiumGate>
        )}
      </Route>
      <Route path="/workshops">
        <PremiumGate featureName="워크샵 노트"><Workshops /></PremiumGate>
      </Route>
      <Route path="/workshops/:id">
        {(params) => (
          <PremiumGate featureName="워크샵 노트">
            <WorkshopDetail params={params as { id: string }} />
          </PremiumGate>
        )}
      </Route>
      <Route path="/pay">
        <PremiumGate featureName="급여 정산"><Pay /></PremiumGate>
      </Route>
      <Route path="/portfolio" component={Portfolio} />
      <Route path="/resume">
        <PremiumGate featureName="이력서"><Resume /></PremiumGate>
      </Route>
      <Route path="/payment-success" component={PaymentSuccess} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <PremiumProvider>
            <Router />
          </PremiumProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
