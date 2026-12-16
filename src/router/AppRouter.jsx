import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import LoginForm from "../components/LoginForm";
import ProjectPage from "../components/ProjectPage";
import DirectAccessGuard from "../components/DirectAccessGaurd";
import GuestGaurd from "../components/GuestGuard";
import AdminGaurd from "../components/AdminGaurd";
import EmployeePage from "../components/EmployeePage";
import AdminUserDetailsPage from "../components/AdminUserDetailsPage";

const DashboardPage = lazy(() => import("../components/DashboardPage"));
const ForgotPasswordPage = lazy(
  () => import("../components/ForgotPasswordPage"),
);
const TasksPage = lazy(() => import("../components/TasksPage"));
const AdminUserManagementPage = lazy(
  () => import("../components/AdminUserManagementPage"),
);
const AdminDeletedUsersPage = lazy(
  () => import("../components/AdminDeletedUsersPage"),
);
const AdminDeletedProjectsPage = lazy(
  () => import("../components/AdminDeletedProjectsPage"),
);

function AppRouter() {
  return (
    <BrowserRouter>
      <div>
        <Suspense
          fallback={
            <p className="p-6 text-sm text-slate-500">Loading workspace...</p>
          }
        >
          <Routes>
            <Route element={<GuestGaurd />}>
              <Route path="/" element={<Navigate to="/login" replace />} />
              <Route path="/login" element={<LoginForm />} />
              <Route
                path="/forgot-password"
                element={<ForgotPasswordPage />}
              />
            </Route>

            {/* Protect dashboard and project management */}
            <Route element={<DirectAccessGuard />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/projects" element={<ProjectPage />} />
              <Route path="/tasks" element={<TasksPage />} />

              <Route path="/employees" element={<EmployeePage />} />
              <Route element={<AdminGaurd />}>
                <Route path="/users" element={<AdminUserManagementPage />} />
                <Route
                  path="/projects/deleted"
                  element={<AdminDeletedProjectsPage />}
                />
                <Route
                  path="/users/deleted"
                  element={<AdminDeletedUsersPage />}
                />
                <Route path="/users/:id" element={<AdminUserDetailsPage />} />
              </Route>
            </Route>

            {/* Redirect unknown URLs to login */}
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </Suspense>
      </div>
    </BrowserRouter>
  );
}

export default AppRouter;
