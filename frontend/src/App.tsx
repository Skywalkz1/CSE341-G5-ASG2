import { Navigate, Route, Routes } from "react-router";
import { AuthProvider } from "./lib/authContext";
import { PreferencesProvider } from "./lib/preferencesContext";
import { RoleGuard } from "./pages/RoleGuard";
import { AdminAuditLogsPage } from "./pages/admin/AdminAuditLogsPage";
import { AdminLayout } from "./pages/admin/AdminLayout";
import { AdminUsersPage } from "./pages/admin/AdminUsersPage";
import { LoginPage } from "./pages/auth/LoginPage";
import { ActivityRunnerPage } from "./pages/child/ActivityRunnerPage";
import { ChildHomePage } from "./pages/child/ChildHomePage";
import { ChildLayout } from "./pages/child/ChildLayout";
import { PreferencesPage } from "./pages/child/PreferencesPage";
import { RewardsPage } from "./pages/child/RewardsPage";
import { AssignmentsPage } from "./pages/teacher/AssignmentsPage";
import { ManageRewardsPage } from "./pages/teacher/ManageRewardsPage";
import { ReportsPage } from "./pages/teacher/ReportsPage";
import { StudentDetailPage } from "./pages/teacher/StudentDetailPage";
import { TeacherDashboardPage } from "./pages/teacher/TeacherDashboardPage";
import { TeacherLayout } from "./pages/teacher/TeacherLayout";

export function App() {
  return (
    <AuthProvider>
      <PreferencesProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route
            path="/child"
            element={
              <RoleGuard allowedRoles={["CHILD"]}>
                <ChildLayout />
              </RoleGuard>
            }
          >
            <Route index element={<ChildHomePage />} />
            <Route path="preferences" element={<PreferencesPage />} />
            <Route path="rewards" element={<RewardsPage />} />
            <Route path="activity/:slug" element={<ActivityRunnerPage />} />
          </Route>

          <Route
            path="/teacher"
            element={
              <RoleGuard allowedRoles={["TEACHER", "ADMIN"]}>
                <TeacherLayout />
              </RoleGuard>
            }
          >
            <Route index element={<TeacherDashboardPage />} />
            <Route path="students/:studentProfileId" element={<StudentDetailPage />} />
            <Route path="assignments" element={<AssignmentsPage />} />
            <Route path="rewards" element={<ManageRewardsPage />} />
            <Route path="reports" element={<ReportsPage />} />
          </Route>

          <Route
            path="/admin"
            element={
              <RoleGuard allowedRoles={["ADMIN"]}>
                <AdminLayout />
              </RoleGuard>
            }
          >
            <Route index element={<Navigate to="/admin/users" replace />} />
            <Route path="users" element={<AdminUsersPage />} />
            <Route path="audit-logs" element={<AdminAuditLogsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </PreferencesProvider>
    </AuthProvider>
  );
}
