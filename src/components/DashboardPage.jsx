import { useEffect, useMemo, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import Sidebar from "./Sidebar";
import useSidebarCollapsed from "./useSidebarCollapsed";
import LogoutButton from "./LogoutButton";
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  CheckSquare,
  FolderKanban,
  Mail,
  Users,
  Check,
} from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { clearUser } from "../redux/authSlice";
import { ChartContainer, ChartTooltipContent } from "./ui/chart";

const chartConfig = {
  completed: { label: "Completed", color: "#075985" },
  pending: { label: "Pending", color: "#cbd5e1" },
  inProgress: { label: "In Progress", color: "#7db8f5" },
};

const initialAnalytics = {
  summary: {
    totalProjects: 0,
    totalTasks: 0,
    completedTasks: 0,
    inProgressTasks: 0,
    pendingTasks: 0,
    overdueTasks: 0,
  },
  projects: [],
  trend: [],
};

function formatShortDate(value) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00Z`));
}

function DashboardPage() {
  const user = useSelector((state) => state.auth.user);
  const { collapsed: sidebarCollapsed, toggleSidebar } = useSidebarCollapsed();
  const canViewAnalytics = ["ADMIN", "MANAGER", "EMPLOYEE"].includes(
    user?.role,
  );
  const [analytics, setAnalytics] = useState(initialAnalytics);
  const [period, setPeriod] = useState(30);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [logoutError, setLogoutError] = useState("");
  const navigate = useNavigate();
  const dispatch = useDispatch();

  useEffect(() => {
    const controller = new AbortController();

    async function fetchAnalytics(showLoading = false) {
      if (showLoading) {
        setLoading(true);
      }
      setError("");

      try {
        const response = await fetch("/api/tasks/dashboard-analytics", {
          credentials: "include",
          signal: controller.signal,
        });
        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Unable to load dashboard data.");
        }

        setAnalytics(result.analytics || initialAnalytics);
      } catch (requestError) {
        if (requestError.name !== "AbortError") {
          setError(requestError.message || "Unable to load dashboard data.");
        }
      } finally {
        if (!controller.signal.aborted && showLoading) setLoading(false);
      }
    }

    function refreshWhenVisible() {
      if (document.visibilityState === "visible") {
        fetchAnalytics();
      }
    }

    fetchAnalytics(true);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    const refreshInterval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchAnalytics();
      }
    }, 30000);

    return () => {
      controller.abort();
      document.removeEventListener("visibilitychange", refreshWhenVisible);
      window.clearInterval(refreshInterval);
    };
  }, []);

  const chartData = useMemo(
    () => analytics.trend.slice(-period),
    [analytics.trend, period],
  );

  const visibleProjects = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return analytics.projects;
    return analytics.projects.filter((project) =>
      project.name.toLowerCase().includes(query),
    );
  }, [analytics.projects, search]);

  async function handleLogout() {
    setLogoutError("");

    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Logout failed. Please try again.");
      }

      dispatch(clearUser());
      navigate("/login", { replace: true });
    } catch (logoutRequestError) {
      setLogoutError(
        logoutRequestError.message || "Unable to log out right now.",
      );
    }
  }

  const today = new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  const totalTaskCount = Number(analytics.summary.totalTasks) || 0;
  const completedTaskCount = Number(analytics.summary.completedTasks) || 0;
  const taskCompletionPercent =
    totalTaskCount > 0
      ? Math.round((completedTaskCount / totalTaskCount) * 100)
      : 0;

  const metricCards = [
    {
      title: "Total Projects",
      value: analytics.summary.totalProjects,
      icon: FolderKanban,
      detail: "Projects you can access",
    },
    {
      title: "Total Tasks",
      value: analytics.summary.totalTasks,
      icon: CheckSquare,
      detail: "Across your projects",
    },
    {
      title: "Completed Tasks",
      value: analytics.summary.completedTasks,
      icon: Check,
      detail: `${analytics.summary.pendingTasks} to do · ${analytics.summary.inProgressTasks} in progress`,
      progress: taskCompletionPercent,
    },
    {
      title: "Overdue Tasks",
      value: analytics.summary.overdueTasks,
      icon: CalendarDays,
      detail: "Past due and not completed",
    },
  ];

  return (
    <div className="min-h-screen bg-[#f5f7fb] text-slate-900">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggle={toggleSidebar}
        onLogout={handleLogout}
        role={user?.role}
      />

      <div
        className={`transition-[padding-left] duration-300 ease-in-out ${
          sidebarCollapsed ? "md:pl-20" : "md:pl-72"
        }`}
      >
        <header className="sticky top-0 z-10 border-b border-slate-200/80 bg-white/90 px-5 py-4 backdrop-blur md:px-8">
          <div className="mx-auto flex max-w-1500px flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sky-800">
                Workspace
              </p>
              <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
              <p className="text-sm text-slate-500">
                Track your tasks and projects
              </p>
            </div>

            {/* <label className="flex min-w-220px flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 md:mx-8 md:max-w-sm">
              <Search size={17} className="shrink-0 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search projects..."
                aria-label="Search projects"
                className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
              />
            </label> */}

            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-700">
              <CalendarDays size={17} className="text-sky-800" />
              <span>{today}</span>
            </div>
          </div>

          <nav className="mx-auto mt-4 flex max-w-1500px gap-2 md:hidden">
            <Link
              to="/dashboard"
              className="rounded-lg bg-sky-900 px-3 py-2 text-sm font-medium text-white"
            >
              Dashboard
            </Link>
            <Link
              to="/projects"
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              Projects
            </Link>
            <Link
              to="/tasks"
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              Tasks
            </Link>
            
            {user?.role === "MANAGER" && (
            <NavLink
              to="/employees"
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-sm font-medium ${
                  isActive
                    ? "bg-sky-900 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`
              }
            >
              <Users size={18} />
              Employees
            </NavLink>
          )}

          {user?.role === "ADMIN" && (
            <NavLink
              to="/users"
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-sm font-medium ${
                  isActive
                    ? "bg-sky-900 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`
              }
            >
              <Users size={18} />
              Users
            </NavLink>
          )}
            <LogoutButton
              onLogout={handleLogout}
              className="ml-auto rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              Log out
            </LogoutButton>

          </nav>
        </header>

        <main className="mx-auto max-w-1500px px-5 py-6 md:px-8 md:py-8">
          {(error || logoutError) && (
            <div
              role="alert"
              className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              <span>{error || logoutError}</span>
              {error && (
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="font-semibold underline"
                >
                  Try again
                </button>
              )}
            </div>
          )}

          <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
            <div className="min-w-0 space-y-5">
              <section className="relative isolate overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                <div className="relative z-10 max-w-xl">
                  <p className="text-sm font-medium text-slate-600">
                    Welcome back,
                  </p>
                  <h2 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
                    {user?.name || "there"}
                  </h2>
                  <p className="mt-2 text-slate-500">
                    Let&apos;s accomplish more today.
                  </p>
                  <Link
                    to="/projects"
                    className="mt-5 inline-flex items-center gap-2 rounded-full bg-sky-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-800"
                  >
                    View Projects <ArrowRight size={16} />
                  </Link>
                </div>
                <div className="pointer-events-none absolute -right-2 -top-8 z-0 hidden h-56 w-56 items-center justify-center rounded-full bg-sky-50 sm:flex">
                  <div className="flex h-36 w-36 items-center justify-center rounded-full border border-sky-100 bg-white text-sky-800 shadow-sm">
                    <CheckSquare size={66} strokeWidth={1.4} />
                  </div>
                </div>
              </section>

              {canViewAnalytics && (
                <>
                  <section
                aria-label="Task and project totals"
                className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
              >
                {metricCards.map(
                  ({ title, value, icon: Icon, detail, progress }) => (
                    <article
                      key={title}
                      className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                    >
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-sky-50 text-sky-900">
                        <Icon size={22} />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm text-slate-600">{title}</p>
                        <p className="text-2xl font-bold">
                          {loading ? "—" : value}
                        </p>
                        <p className="truncate text-xs text-slate-400">
                          {detail}
                        </p>
                        {progress !== undefined && !loading && (
                          <div className="mt-2">
                            <div
                              role="progressbar"
                              aria-label="Overall task completion"
                              aria-valuemin={0}
                              aria-valuemax={100}
                              aria-valuenow={progress}
                              className="h-1.5 overflow-hidden rounded-full bg-slate-100"
                            >
                              <div
                                className="h-full rounded-full bg-sky-800 transition-[width]"
                                style={{ width: `${progress}%` }}
                              />
                            </div>
                            <p className="mt-1 text-xs font-medium text-slate-500">
                              {progress}% complete overall
                            </p>
                          </div>
                        )}
                      </div>
                      {/* <ArrowRight
                      size={17}
                      className="ml-auto shrink-0 text-sky-900"
                    /> */}
                    </article>
                  ),
                )}
                  </section>

                  <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <BarChart3 size={20} className="text-sky-900" />
                    <div>
                      <h2 className="font-bold">Task Activity</h2>
                      <p className="text-xs text-slate-500">
                        Tasks created in this period, by current status
                      </p>
                    </div>
                  </div>
                  <select
                    value={period}
                    onChange={(event) => setPeriod(Number(event.target.value))}
                    aria-label="Chart date range"
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-sky-700"
                  >
                    <option value={7}>Last 7 days</option>
                    <option value={30}>Last 30 days</option>
                  </select>
                </div>

                <div className="mb-3 flex flex-wrap gap-x-5 gap-y-2 pl-1">
                  {Object.entries(chartConfig).map(([key, item]) => (
                    <span
                      key={key}
                      className="flex items-center gap-2 text-xs text-slate-600"
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      {item.label}
                    </span>
                  ))}
                </div>

                <div className="h-[270px] w-full">
                  {loading ? (
                    <div className="flex h-full items-center justify-center text-sm text-slate-400">
                      Loading chart...
                    </div>
                  ) : (
                    <ChartContainer config={chartConfig} className="h-full">
                      <LineChart
                        data={chartData}
                        margin={{ top: 10, right: 12, left: -18, bottom: 0 }}
                      >
                        <CartesianGrid
                          vertical={false}
                          stroke="#e8edf4"
                          strokeDasharray="3 3"
                        />
                        <XAxis
                          dataKey="date"
                          tickFormatter={formatShortDate}
                          tickLine={false}
                          axisLine={false}
                          tick={{ fill: "#64748b", fontSize: 11 }}
                          minTickGap={30}
                        />
                        <YAxis
                          allowDecimals={false}
                          tickLine={false}
                          axisLine={false}
                          tick={{ fill: "#64748b", fontSize: 11 }}
                        />
                        <Tooltip
                          content={
                            <ChartTooltipContent
                              labelFormatter={formatShortDate}
                            />
                          }
                        />
                        {Object.entries(chartConfig).map(([key, item]) => (
                          <Line
                            key={key}
                            type="monotone"
                            dataKey={key}
                            name={item.label}
                            stroke={`var(--color-${key})`}
                            strokeWidth={2.5}
                            dot={{ r: 3, strokeWidth: 0 }}
                            activeDot={{ r: 5 }}
                          />
                        ))}
                      </LineChart>
                    </ChartContainer>
                  )}
                </div>
                {!loading &&
                  chartData.length > 0 &&
                  chartData.every(
                    (day) =>
                      day.completed === 0 &&
                      day.pending === 0 &&
                      day.inProgress === 0,
                  ) && (
                    <p className="text-center text-sm text-slate-500">
                      No task activity for this period yet.
                    </p>
                  )}
                  </section>
                </>
              )}
            </div>

            <aside className="space-y-5">
              <section className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
                <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full border-[3px] border-sky-900 bg-sky-50 text-3xl font-bold text-sky-900">
                  {user?.name?.trim()?.charAt(0)?.toUpperCase() || "U"}
                </div>
                <h2 className="mt-4 text-lg font-bold">
                  {user?.name || "User"}
                </h2>
                <span className="mt-2 inline-flex rounded-full bg-sky-900 px-4 py-1 text-xs font-semibold text-white">
                  {user?.role === "ADMIN"
                    ? "Admin"
                    : user?.role === "MANAGER"
                      ? "Manager"
                      : "Employee"}
                </span>
                {user?.email && (
                  <p className="mt-4 flex items-center justify-center gap-2 border-t border-slate-100 pt-4 text-sm text-slate-600">
                    <Mail size={15} />
                    <span className="break-all">{user.email}</span>
                  </p>
                )}
              </section>

              {canViewAnalytics && (
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h2 className="font-bold">Your projects</h2>
                  <Link
                    to="/projects"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-sky-900 hover:underline"
                  >
                    View all <ArrowRight size={14} />
                  </Link>
                </div>

                {loading ? (
                  <p className="py-6 text-center text-sm text-slate-400">
                    Loading projects...
                  </p>
                ) : visibleProjects.length === 0 ? (
                  <div className="py-6 text-center">
                    <FolderKanban
                      size={28}
                      className="mx-auto text-slate-300"
                    />
                    <p className="mt-2 text-sm text-slate-500">
                      {search
                        ? "No matching projects."
                        : "No projects to show yet."}
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {visibleProjects.map((project) => {
                      const percent = project.totalTasks
                        ? Math.round(
                            (project.completedTasks / project.totalTasks) * 100,
                          )
                        : 0;
                      return (
                        <li
                          key={project.id}
                          className="py-4 first:pt-0 last:pb-0"
                        >
                          <Link
                            to="/projects"
                            className="group flex items-start gap-3"
                          >
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-900 text-white">
                              <FolderKanban size={19} />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-semibold group-hover:text-sky-900">
                                {project.name}
                              </span>

                              {user?.role === "ADMIN" && (
                                <span className="mt-1 block text-xs text-slate-500">
                                  Manager: {project.creator?.name || "Unknown"}
                                </span>
                              )}
                              <span className="mt-1 block text-xs text-slate-500">
                                {project.completedTasks} / {project.totalTasks}{" "}
                                tasks completed
                              </span>
                              <span className="mt-2 flex items-center gap-2">
                                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                                  <span
                                    className="block h-full rounded-full bg-sky-800"
                                    style={{ width: `${percent}%` }}
                                  />
                                </span>
                                <span className="text-xs font-semibold text-slate-600">
                                  {percent}%
                                </span>
                              </span>
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
                </section>
              )}
            </aside>
          </div>
        </main>
      </div>
    </div>
  );
}

export default DashboardPage;
