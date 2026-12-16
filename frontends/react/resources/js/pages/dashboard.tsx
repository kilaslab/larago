import AppLayout from '@/layouts/app-layout';
import { DashboardOverview } from '@/modules/dashboard/dashboard-overview';

export default function Dashboard() {
    return (
        <AppLayout>
            <DashboardOverview />
        </AppLayout>
    );
}
