import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import Sidebar from "./Sidebar";
import useSidebarCollapsed from "./useSidebarCollapsed";
import LogoutButton from "./LogoutButton";
import {
  ArrowRight,
  CheckSquare,
  ChevronDown,
  FolderKanban,
} from "lucide-react";
import { clearUser } from "../redux/authSlice";
import {
  taskPriorityColors,
  taskStatusColors,
} from "./tasksPage/taskDisplayStyles";
import TaskRemarks from "./tasksPage/TaskRemarks";

const taskStatusLabels = {
  TODO: "To do",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
  ON_HOLD: "On hold",
};

async function requestTasks(
  search = "",
  sortBy = "newest",
  page = 1,
  signal,
  overdue = false,
  statusFilter = "",
) {
  const response = await fetch(
    `/api/tasks?search=${encodeURIComponent(search)}&sortBy=${sortBy}&page=${page}&overdue=${overdue}&status=${statusFilter}`,
    {
      credentials: "include",
      signal,
    },
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to load your tasks.");
  }

  return result;
}

function TasksPage() {
  const user = useSelector((state) => state.auth.user);
  const { collapsed: sidebarCollapsed, toggleSidebar } = useSidebarCollapsed();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingTaskId, setUpdatingTaskId] = useState(null);
  const [logoutError, setLogoutError] = useState("");
  const [taskSearch, setTaskSearch] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [page, setPage] = useState(1); // tracks the current page
  const [pagination, setPagination] = useState({}); //store the pagination info received from the backend

  const [showOverdue, setShowOverdue] = useState(false);
  const [expandedTaskIds, setExpandedTaskIds] = useState(() => new Set());

  const isManager = user?.role === "MANAGER";
  const isAdmin = user?.role === "ADMIN";
  const navigate = useNavigate();
  const dispatch = useDispatch();

  useEffect(() => {
    const controller = new AbortController();

    async function loadTasks() {
      setLoading(true);

      try {
        const data = await requestTasks(
          debouncedSearch,
          sortBy,
          page,
          controller.signal,
          showOverdue,
          statusFilter,
        );

        setError("");
        console.log("task api response,", data);
        setTasks(data.tasks || []);

        setPagination(data.pagination || {});
      } catch (requestError) {
        if (requestError.name !== "AbortError") {
          setError(requestError.message || "Unable to load your tasks.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadTasks();

    return () => controller.abort();
  }, [debouncedSearch, sortBy, page, showOverdue, statusFilter]);

  //debounced useEffect
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(taskSearch);
    }, 500);

    return () => clearTimeout(timer);
  }, [taskSearch]);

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

      // setTasks(await requestTasks(taskSearch, sortBy, page));
      const data = await requestTasks(
        debouncedSearch,
        sortBy,
        page,
        undefined,
        showOverdue,
        statusFilter,
      );

      setTasks(data.tasks || []);
      setPagination(data.pagination || {});
      setError("");
    } catch (requestError) {
      setError(requestError.message || "Unable to update task status.");
    } finally {
      setUpdatingTaskId(null);
    }
  }

  function toggleTaskDetails(taskId) {
    setExpandedTaskIds((currentIds) => {
      const nextIds = new Set(currentIds);
      if (nextIds.has(taskId)) {
        nextIds.delete(taskId);
      } else {
        nextIds.add(taskId);
      }
      return nextIds;
    });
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

  function formatCompletionDate(date) {
    if (!date) return "—";
    const parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime())) return "—";
    return new Intl.DateTimeFormat("en", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(parsedDate);
  }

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
              className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {error || logoutError}
            </div>
          )}

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
              <label className="flex min-w-55 flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
                <input
                  type="search"
                  value={taskSearch}
                  onChange={(event) => {
                    setTaskSearch(event.target.value);
                    setLoading(true);
                    setPage(1);
                  }}
                  placeholder="Search tasks..."
                  aria-label="Search tasks"
                  className="w-full bg-transparent text-sm outline-none"
                />

                <div className="flex items-center gap-2">
                  <select
                    value={sortBy}
                    onChange={(event) => {
                      setSortBy(event.target.value);
                      setStatusFilter("");
                      setPage(1);
                    }}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                  >
                    <option value="newest">Newest first</option>
                    <option value="oldest">Oldest first</option>
                    <option value="dueDate">Due date</option>
                    <option value="priority">Priority</option>
                    <option value="title">Title (A–Z)</option>
                    <option value="status">Status</option>
                  </select>

                  {sortBy === "status" && (
                    <select
                      value={statusFilter}
                      onChange={(event) => {
                        setStatusFilter(event.target.value);
                        setPage(1);
                      }}
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                    >
                      <option value="">Select status</option>
                      <option value="TODO">To do</option>
                      <option value="IN_PROGRESS">In progress</option>
                      <option value="COMPLETED">Completed</option>
                      <option value="ON_HOLD">On hold</option>
                    </select>
                  )}
                </div>

                <label className="flex items-center gap-2 text-sm text-slate-600">
                  <input
                    type="checkbox"
                    checked={showOverdue}
                    onChange={(event) => {
                      setShowOverdue(event.target.checked);
                      setPage(1);
                    }}
                    className="h-4 w-4 accent-sky-800"
                  />
                  Show overdue tasks
                </label>
              </label>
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
              <>
                <div className="space-y-4 bg-slate-50/70 p-4 sm:p-5">
                  {tasks.map((task) => {
                    const detailsExpanded = expandedTaskIds.has(task.id);

                    return (
                    <article
                      key={task.id}
                      className="grid gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-5"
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
                            {(isManager || isAdmin)
                              ? ` · assigned to ${task.user?.name || "Unassigned"}`
                              : ""}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            Due {formatDate(task.dueDate)}
                          </p>
                          {isAdmin && (
                            <div className="mt-2 space-y-1 text-xs text-slate-500">
                              <p>
                                Completed by:{" "}
                                {task.completedByName ||
                                  task.completedBy?.name ||
                                  task.completedByUser?.name ||
                                  "—"}
                              </p>
                              <p>
                                Completion date:{" "}
                                {formatCompletionDate(task.completedAt)}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                        <label
                          className="sr-only"
                          htmlFor={`status-${task.id}`}
                        >
                          Status for {task.title}
                        </label>
                        <select
                          id={`status-${task.id}`}
                          value={task.status}
                          onChange={(event) =>
                            handleStatusChange(task.id, event.target.value)
                          }
                          disabled={updatingTaskId === task.id}
                          className={`rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none transition focus:border-sky-800 disabled:opacity-60 ${
                            taskStatusColors[task.status] ||
                            "bg-white text-slate-900"
                          }`}
                        >
                          {Object.entries(taskStatusLabels).map(
                            ([status, label]) => (
                              status === "ON_HOLD" ? null : (
                                <option key={status} value={status}>
                                  {label}
                                </option>
                              )
                            ),
                          )}
                          {task.status === "ON_HOLD" && (
                            <option value="ON_HOLD" disabled>
                              On hold
                            </option>
                          )}
                        </select>
                        <span
                          className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                            taskPriorityColors[task.priority] ||
                            "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {task.priority || "MEDIUM"}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleTaskDetails(task.id)}
                          aria-expanded={detailsExpanded}
                          aria-controls={`task-details-${task.id}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-white px-3 py-2 text-xs font-semibold text-sky-900 transition hover:bg-sky-50"
                        >
                          Details
                          <ChevronDown
                            size={15}
                            className={`transition-transform duration-300 ${
                              detailsExpanded ? "rotate-180" : ""
                            }`}
                          />
                        </button>
                        {/* <Link
                        to="/projects"
                        aria-label={`Open projects to manage ${task.title}`}
                        className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-sky-800 hover:text-sky-900"
                      >
                        <ArrowRight size={17} />
                      </Link> */}
                      </div>
                      <div className="sm:col-span-2">
                        <TaskRemarks
                          task={task}
                          onStatusUpdated={(taskId, status) =>
                            setTasks((currentTasks) =>
                              currentTasks.map((currentTask) =>
                                currentTask.id === taskId
                                  ? { ...currentTask, status }
                                  : currentTask,
                              ),
                            )
                          }
                        />
                      </div>
                      <div
                        id={`task-details-${task.id}`}
                        className={`sm:col-span-2 grid transition-[grid-template-rows] duration-300 ease-in-out ${
                          detailsExpanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                        }`}
                      >
                        <div className="overflow-hidden">
                          <div className="mt-1 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                            <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">
                              {task.description?.trim() ||
                                "No description available."}
                            </p>
                          </div>
                        </div>
                      </div>
                    </article>
                    );
                  })}
                </div>

                {pagination.totalPages > 1 && (
                  <div className="mt-8 mb-6 flex items-center justify-center gap-4">
                    <button
                      onClick={() => setPage((prev) => prev - 1)}
                      disabled={page === 1}
                      className="rounded-lg bg-gray-700 px-4 py-2 text-white disabled:opacity-40"
                    >
                      Previous
                    </button>

                    {/* <span className="text-white">
                        Page {pagination.currentPage} of {pagination.totalPages}
                      </span> */}

                    {Array.from(
                      { length: pagination.totalPages },
                      (_, index) => index + 1,
                    ).map((pageNumber) => (
                      <button
                        key={pageNumber}
                        onClick={() => setPage(pageNumber)}
                        className={`px-3 py-2 rounded-md transition-colors ${
                          page === pageNumber
                            ? "bg-cyan-100 text-cyan-700 font-semibold"
                            : "text-gray-500 hover:bg-gray-100 hover:text-cyan-700"
                        }`}
                      >
                        {pageNumber}
                      </button>
                    ))}

                    <button
                      onClick={() => setPage((prev) => prev + 1)}
                      disabled={page === pagination.totalPages}
                      className="rounded-lg bg-gray-700 px-4 py-2 text-white disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}

export default TasksPage;
