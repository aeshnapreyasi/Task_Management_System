import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  ArrowRight,
  Check,
  CheckSquare,
  FolderKanban,
  LayoutDashboard,
  ListChecks,
  LogOut,
  SquareKanban,
} from "lucide-react";
import { clearUser } from "../redux/authSlice";

const taskStatusLabels = {
  TODO: "To do",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
};

async function requestTasks(signal) {
  const response = await fetch("/api/tasks", {
    credentials: "include",
    signal,
  });
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to load your tasks.");
  }

  return result.tasks || [];
}

function TasksPage() {
  const user = useSelector((state) => state.auth.user);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingTaskId, setUpdatingTaskId] = useState(null);
  const [logoutError, setLogoutError] = useState("");
  const isManager = user?.role === "MANAGER";
  const navigate = useNavigate();
  const dispatch = useDispatch();

  useEffect(() => {
    const controller = new AbortController();

    async function loadTasks() {
      try {
        const nextTasks = await requestTasks(controller.signal);
        setError("");
        setTasks(nextTasks);
      } catch (requestError) {
        if (requestError.name !== "AbortError") {
          setError(requestError.message || "Unable to load your tasks.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadTasks();
    return () => controller.abort();
  }, []);

  async function handleStatusChange(taskId, status) {
    setUpdatingTaskId(taskId);
    setError("");

    try {
      const response = await fetch(`/api/tasks/${taskId}/status`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to update task status.");
      }

      setTasks(await requestTasks());
      setError("");
    } catch (requestError) {
      setError(requestError.message || "Unable to update task status.");
    } finally {
      setUpdatingTaskId(null);
    }
  }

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

  function formatDate(date) {
    if (!date) return "No due date";
    return new Intl.DateTimeFormat("en", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(new Date(date));
  }

  return (
    <div className="min-h-screen bg-[#f5f7fb] text-slate-900">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-56 flex-col bg-[#080b0f] px-4 py-6 text-white md:flex">
        <Link to="/dashboard" className="mb-10 flex items-center gap-3 px-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-sky-800">
            <Check size={21} strokeWidth={3} />
          </span>
          <span className="text-lg font-bold tracking-tight">Taskly</span>
        </Link>

        <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
          Workspace
        </p>
        <nav className="space-y-1">
          <NavLink
            to="/dashboard"
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${
                isActive
                  ? "bg-sky-900 text-white"
                  : "text-slate-300 hover:bg-white/10"
              }`
            }
          >
            <LayoutDashboard size={18} />
            Dashboard
          </NavLink>
          <NavLink
            to="/projects"
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${
                isActive
                  ? "bg-sky-900 text-white"
                  : "text-slate-300 hover:bg-white/10"
              }`
            }
          >
            <SquareKanban size={18} />
            Projects
          </NavLink>
          <NavLink
            to="/tasks"
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${
                isActive
                  ? "bg-sky-900 text-white"
                  : "text-slate-300 hover:bg-white/10"
              }`
            }
          >
            <ListChecks size={18} />
            Tasks
          </NavLink>
        </nav>

        <button
          type="button"
          onClick={handleLogout}
          className="mt-auto flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
        >
          <LogOut size={18} />
          Log out
        </button>
      </aside>

      <div className="md:pl-56">
        <header className="border-b border-slate-200/80 bg-white px-5 py-5 md:px-8">
          <div className="mx-auto flex max-w-1500px items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sky-800">
                Workspace
              </p>
              <h1 className="text-2xl font-bold tracking-tight">Tasks</h1>
              <p className="text-sm text-slate-500">
                Review your work and keep tasks moving
              </p>
            </div>
            <Link
              to="/projects"
              className="hidden items-center gap-2 rounded-xl bg-sky-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-800 sm:inline-flex"
            >
              Open projects <ArrowRight size={16} />
            </Link>
          </div>
          <nav className="mx-auto mt-4 flex max-w-1500px gap-2 md:hidden">
            <Link
              to="/dashboard"
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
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
              className="rounded-lg bg-sky-900 px-3 py-2 text-sm font-medium text-white"
            >
              Tasks
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="ml-auto rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              Log out
            </button>
          </nav>
        </header>

        <main className="mx-auto max-w-1500px px-5 py-6 md:px-8 md:py-8">
          {(error || logoutError) && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {error || logoutError}
            </div>
          )}

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
              <div>
                <h2 className="font-bold">All tasks</h2>
                <p className="mt-1 text-sm text-slate-500">
                  {loading
                    ? "Loading your task list..."
                    : `${tasks.length} ${tasks.length === 1 ? "task" : "tasks"}`}
                </p>
              </div>
              <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-900">
                {isManager ? "Manager view" : "Your assignments"}
              </span>
            </div>

            {loading ? (
              <p className="px-6 py-12 text-center text-sm text-slate-500">
                Loading tasks...
              </p>
            ) : tasks.length === 0 ? (
              <div className="px-6 py-14 text-center">
                <CheckSquare size={34} className="mx-auto text-slate-300" />
                <h3 className="mt-3 font-semibold">No tasks yet</h3>
                <p className="mt-1 text-sm text-slate-500">
                  {isManager
                    ? "Create a task from one of your projects to get started."
                    : "Tasks assigned to you will appear here."}
                </p>
                <Link
                  to="/projects"
                  className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-sky-900 hover:underline"
                >
                  Browse projects <ArrowRight size={15} />
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {tasks.map((task) => (
                  <article
                    key={task.id}
                    className="grid gap-4 px-5 py-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:px-6"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-900">
                        <FolderKanban size={19} />
                      </span>
                      <div className="min-w-0">
                        <h3 className="wrap-break-word font-semibold">
                          {task.title}
                        </h3>
                        <p className="mt-1 text-sm text-slate-500">
                          {task.project?.name || "Project"}
                          {isManager && task.user?.name
                            ? ` · assigned to ${task.user.name}`
                            : ""}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          Due {formatDate(task.dueDate)} ·{" "}
                          {task.priority?.toLowerCase() || "medium"} priority
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                      {isManager ? (
                        <span
                          className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                            task.status === "COMPLETED"
                              ? "bg-emerald-50 text-emerald-700"
                              : task.status === "IN_PROGRESS"
                                ? "bg-sky-50 text-sky-800"
                                : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {taskStatusLabels[task.status] || task.status}
                        </span>
                      ) : (
                        <label className="sr-only" htmlFor={`status-${task.id}`}>
                          Status for {task.title}
                        </label>
                      )}
                      {!isManager && (
                        <select
                          id={`status-${task.id}`}
                          value={task.status}
                          onChange={(event) =>
                            handleStatusChange(task.id, event.target.value)
                          }
                          disabled={updatingTaskId === task.id}
                          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-sky-800 disabled:opacity-60"
                        >
                          {Object.entries(taskStatusLabels).map(
                            ([status, label]) => (
                              <option key={status} value={status}>
                                {label}
                              </option>
                            ),
                          )}
                        </select>
                      )}
                      <Link
                        to="/projects"
                        aria-label={`Open projects to manage ${task.title}`}
                        className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-sky-800 hover:text-sky-900"
                      >
                        <ArrowRight size={17} />
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}

export default TasksPage;
