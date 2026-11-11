import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import RegisterForm from "../components/RegisterForm";
import LoginForm from "../components/LoginForm";
import ProjectPage from "../components/ProjectPage";
import DirectAccessGuard from "../components/DirectAccessGaurd";

const DashboardPage = lazy(() => import("../components/DashboardPage"));
const TasksPage = lazy(() => import("../components/TasksPage"));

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
            <Route path="/" element={<RegisterForm />} />
            <Route path="/login" element={<LoginForm />} />

            {/* Protect dashboard and project management */}
            <Route element={<DirectAccessGuard />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/projects" element={<ProjectPage />} />
              <Route path="/tasks" element={<TasksPage />} />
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
