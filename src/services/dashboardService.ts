import type { DashboardStats } from '@/lib/types';
import { dashboardStats } from '@/store/selectors';
import { db } from './store';

/** Overview numbers, computed from the Redux data (same definitions as the backend's admin dashboard). */
export async function getDashboard(days: number): Promise<DashboardStats> {
  return dashboardStats(db(), days);
}
