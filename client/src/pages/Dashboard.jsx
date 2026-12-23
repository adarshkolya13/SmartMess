import Planner from '../components/Planner';
// src/pages/Dashboard.jsx
import Header from '../components/Header';
import KpiRow from '../components/KpiRow';
import WastageOverviewChart from '../components/WastageOverviewChart';
import TodaysPrediction from '../components/TodaysPrediction';
import TodaysMenu from '../components/TodaysMenu';
import MealWiseWastage from '../components/MealWiseWastage';
import TopWastedItems from '../components/TopWastedItems';
import RecentAlerts from '../components/RecentAlerts';
import SmartWasteScore from '../components/SmartWasteScore';
import WasteHeatmap from '../components/WasteHeatmap';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../hooks/useApi';
import { dashboardApi } from '../api/client';

export default function Dashboard() {
  const { admin } = useAuth();
  const { data: alerts } = useApi(() => dashboardApi.alerts(20), []);
  const unread = (alerts || []).filter((a) => !a.is_read).length;

  return (
    <div>
      <Header adminName={admin?.name?.split(' ')[0] || 'Mess Admin'} unreadAlerts={unread} />

      <Planner />
      <KpiRow />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 mb-5 items-stretch">
        <div className="xl:col-span-1">
          <WastageOverviewChart />
        </div>
        <TodaysPrediction />
        <TodaysMenu />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-5">
        <MealWiseWastage />
        <TopWastedItems />
        <RecentAlerts />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <SmartWasteScore />
        <WasteHeatmap />
      </div>
    </div>
  );
}
