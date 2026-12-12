import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { AppLayout } from './components/layout/AppLayout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import BOMListPage from './pages/BOMListPage';
import BOMDetailPage from './pages/BOMDetailPage';
import DailyPlanPage from './pages/DailyPlanPage';
import PartListPage from './pages/PartListPage';
import ItemMasterPage from './pages/ItemMasterPage';
import PSIPage from './pages/PSIPage';
import EfficiencyPage from './pages/EfficiencyPage';
import WIPPage from './pages/WIPPage';
import ImportPage from './pages/ImportPage';
import AdminPage from './pages/AdminPage';
import AIChatPage from './pages/AIChatPage';
import TicketListPage from './pages/TicketListPage';
import ProfilePage from './pages/ProfilePage';
import LogisticsPage from './pages/LogisticsPage';
import PlantMapPage from './pages/PlantMapPage';
import SupplierMapPage from './pages/SupplierMapPage';
import TrackingPage from './pages/TrackingPage';

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30000 } },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/bom" element={<BOMListPage />} />
              <Route path="/bom/:modelCode" element={<BOMDetailPage />} />
              <Route path="/dp" element={<DailyPlanPage />} />
              <Route path="/pl" element={<PartListPage />} />
              <Route path="/items" element={<ItemMasterPage />} />
              <Route path="/psi" element={<PSIPage />} />
              <Route path="/efficiency" element={<EfficiencyPage />} />
              <Route path="/wip" element={<WIPPage />} />
              <Route path="/import" element={<ImportPage />} />
              <Route path="/ai" element={<AIChatPage />} />
              <Route path="/tickets" element={<TicketListPage />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/logistics" element={<LogisticsPage />} />
              <Route path="/logistics/plant" element={<PlantMapPage />} />
              <Route path="/logistics/suppliers" element={<SupplierMapPage />} />
              <Route path="/logistics/tracking" element={<TrackingPage />} />
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
