import type { Metadata } from "next";
import { DashboardScreen } from "@/components/dashboard/DashboardScreen";

export const metadata: Metadata = { title: "Dashboard · UNIVER25" };

export default function DashboardPage() {
  return <DashboardScreen />;
}
