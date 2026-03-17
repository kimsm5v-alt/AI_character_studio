import { redirect } from "next/navigation";

export default function DashboardPage() {
  // 새로운 대시보드 페이지로 리다이렉트
  redirect("/admin/dashboard");
}
