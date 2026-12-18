import { ProtectedRoute } from "../components/common/ProtectedRoute";
import { useSeoTitle } from "../components/common/StateViews";
import { AdminDashboard } from "./admin/AdminDashboard";
import { AdminLogin } from "./admin/AdminLogin";

export function AdminPage() {
  useSeoTitle("Admin Console", "Protected role-based content management console for AWS Student Builder Group.");
  return (
    <ProtectedRoute fallback={<AdminLogin />}>
      <AdminDashboard />
    </ProtectedRoute>
  );
}
