import { Route, Routes } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { CollectorFleetPage } from '../pages/CollectorFleetPage';
import { EgressProofPage } from '../pages/EgressProofPage';
import { IncidentsPage } from '../pages/IncidentsPage';
import { InfrastructurePage } from '../pages/InfrastructurePage';
import { NetworkPage } from '../pages/NetworkPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { OverviewPage } from '../pages/OverviewPage';
import { RecommendationsPage } from '../pages/RecommendationsPage';
import { SecurityPage } from '../pages/SecurityPage';

export function AppRouter() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<OverviewPage />} />
        <Route path="/infrastructure" element={<InfrastructurePage />} />
        <Route path="/network" element={<NetworkPage />} />
        <Route path="/security" element={<SecurityPage />} />
        <Route path="/collectors" element={<CollectorFleetPage />} />
        <Route path="/incidents" element={<IncidentsPage />} />
        <Route path="/recommendations" element={<RecommendationsPage />} />
        <Route path="/egress" element={<EgressProofPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
