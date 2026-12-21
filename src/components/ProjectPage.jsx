import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { clearUser } from "../redux/authSlice";
import Sidebar from "./Sidebar";
import useSidebarCollapsed from "./useSidebarCollapsed";
import LogoutButton from "./LogoutButton";
import {
  ArrowRight,
  CalendarDays,
  FolderKanban,
  Plus,
  Search,
} from "lucide-react";
import ViewTask from "./tasksPage/ViewTask";
import CreateTask from "./tasksPage/CreateTask";
import TaskProgress from "./tasksPage/TaskProgress";
import UpdateTask from "./tasksPage/UpdateTask";
import DeleteTask from "./tasksPage/DeleteTask";

function formatProjectStartDate(value) {
  if (!value) return "";

  const datePart = String(value).slice(0, 10);
  const [year, month, day] = datePart.split("-").map(Number);
  if (!year || !month || !day) return "";

  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(year, month - 1, day));
}

export default function ProjectPage() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [employeesLoading, setEmployeesLoading] = useState(false);
  const [employeesError, setEmployeesError] = useState("");
  //fetching managers by the admin
  const [managers, setManagers] = useState([]);
  const [selectedManager, setSelectedManager] = useState("");
  const [managersLoading, setManagersLoading] = useState(false);
  const [managersError, setManagersError] = useState("");
  const [managerSearch, setManagerSearch] = useState("");

  // Store all selected employee IDs because one project can have multiple assignees.
  const [employeeSearch, setEmployeeSearch] = useState("");
  const [selectedEmployees, setSelectedEmployees] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [tasks, setTasks] = useState([]); // store the fetched tasks
  const [tasksLoading, setTasksLoading] = useState(false); //will check the task loading status
  const [isTaskFormOpen, setIsTaskFormOpen] = useState(false);
  const [tasksError, setTasksError] = useState("");
  const [taskSaving, setTaskSaving] = useState(false);
  const [projectTaskCounts, setProjectTaskCounts] = useState({});
  const [taskCountsError, setTaskCountsError] = useState("");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  //for pagination
  const [page, setPage] = useState(1); // tracks the current page
  const [pagination, setPagination] = useState({}); // store the pagination information received from the backend

  //to update the task
  const [edititingTask, setEditingTask] = useState(null);
  const [taskUpdating, setTaskUpdating] = useState(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState("");
  const [formError, setFormError] = useState("");

  //to delete the task
  const [deletingTask, setDeletingTask] = useState(null);
  const [taskDeleting, setTaskDeleting] = useState(false);

  const user = useSelector((state) => state.auth.user); // now this page will directly take the details from the react redux store
  const { collapsed: sidebarCollapsed, toggleSidebar } = useSidebarCollapsed();
  const isManager = user?.role === "MANAGER";
  const isAdmin = user?.role === "ADMIN";
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const today = new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
  const visibleProjects = projects.filter((project) =>
    project.name.toLowerCase().includes(search.trim().toLowerCase()),
  );

  const fetchProjectTaskCounts = useCallback(async () => {
    setTaskCountsError("");

    try {
      const response = await fetch("/api/tasks/summary", {
        method: "GET",
        credentials: "include",
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch tasks");
      }

      setProjectTaskCounts(data.counts || {});
    } catch (error) {
      console.error("Failed to fetch task summary:", error);
      setTaskCountsError(error.message || "Failed to load task progress.");
    }
  }, []);

  const fetchProjects = useCallback(async () => {
    try {
      const response = await fetch(
        `/api/projects?search=${encodeURIComponent(debouncedSearch)}&sortBy=${sortBy}&page=${page}`,
        {
          method: "GET",
          credentials: "include",
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch projects");
      }

      setError("");
      setProjects(data.projects || []);
      setPagination(data.pagination);
      await fetchProjectTaskCounts();
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, sortBy, page, fetchProjectTaskCounts]);

  useEffect(() => {
    fetchProjects();
    const refreshInterval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchProjectTaskCounts();
      }
    }, 30000);

    return () => window.clearInterval(refreshInterval);
  }, [fetchProjects, fetchProjectTaskCounts]);

  //debounce useEffect
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 500);

    return () => clearTimeout(timer);
  }, [search]);

  const fetchEmployees = useCallback(async () => {
    setEmployeesLoading(true);
    setEmployeesError("");

    try {
      const response = await fetch("/api/projects/employees", {
        method: "GET",
        credentials: "include",
      });

      const result = await response.json();
      console.log("status=====", response.status);
      console.log("result is:====", result);

      if (!response.ok) {
        throw new Error(result.message || "Failed to fetch employees");
      }

      setEmployees(result.employees || []);
    } catch (err) {
      setEmployees([]);
      setEmployeesError(err.message || "Failed to fetch employees");
    } finally {
      setEmployeesLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isManager) {
      Promise.resolve().then(fetchEmployees);
    }
  }, [fetchEmployees, isManager]);

  //fetching managers by the admin
  const fetchManagers = useCallback(async () => {
    setManagersLoading(true);
    setManagersError("");

    try {
      const response = await fetch("/api/users", {
        method: "GET",
        credentials: "include",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to fetch managers");
      }

      setManagers(
        (result.users || []).filter((user) => user.role === "MANAGER"),
      );
    } catch (error) {
      setManagers([]);
      setManagersError(error.message || "Failed to fetch managers");
    } finally {
      setManagersLoading(false);
    }
  }, []);

  const fetchEmployeesForAdmin = async (managerId) => {
    setEmployeesLoading(true);
    setEmployeesError("");
    setEmployees([]);

    console.log("Current logged-in user:", user);

    try {
      const response = await fetch("/api/users", {
        credentials: "include",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to fetch employees");
      }

      const assignedEmployees = (result.users || []).filter(
        (user) =>
          user.role === "EMPLOYEE" &&
          user.managerAssignments?.some(
            (assignment) => assignment.manager.id === managerId,
          ),
      );

      setEmployees(assignedEmployees);
    } catch (err) {
      setEmployeesError(err.message || "Failed to fetch employees");
    } finally {
      setEmployeesLoading(false);
    }
  };

  const filteredManagers = managers.filter((manager) =>
    `${manager.name} ${manager.email}`
      .toLowerCase()
      .includes(managerSearch.toLowerCase()),
  );

  // fetching the tasks when the task button is clicked
  const fetchTasks = async (projectId) => {
    setTasksLoading(true);
    setTasksError("");
    setTasks([]);

    try {
      const response = await fetch(`/api/tasks?projectId=${projectId}`, {
        method: "GET",
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch tasks!");
      }

      setTasks(data.tasks || []);
    } catch (error) {
      console.log("Status update error:", error);
      setTasksError(error.message || "Something went wrong!");
    } finally {
      setTasksLoading(false);
    }
  };

  //function to createTask and to make api call so that, manager can create the task and assigend to the employee
  // console.log("Selected project:", selectedProject);
  // console.log("Assigned employees:", selectedProject?.assignments);
  const handleCreateTask = async (taskData) => {
    if (!selectedProject) return;

    setTaskSaving(true);
    setTasksError("");

    try {
      const response = await fetch("/api/tasks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          ...taskData,
          projectId: selectedProject.id,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to create task!");
      }

      setIsTaskFormOpen(false);
      await fetchTasks(selectedProject.id);
    } catch (error) {
      setTasksError(error.message || "Failed to create task!");
    } finally {
      setTaskSaving(false);
    }
  };

  //function to update the task status
  const handleStatusChange = async (taskId, status) => {
    console.log("Sending status:", taskId, status);
    try {
      const response = await fetch(`api/tasks/${taskId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ status }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to update task status");
      }

      if (selectedProject) {
        await fetchTasks(selectedProject.id);
        await fetchProjectTaskCounts();
      }
    } catch (error) {
      setTasksError(error.message || "Failed to update task status");
    }
  };

  function openCreateModal() {
    setEditingProject(null);
    setName("");
    setDescription("");
    setStartDate("");
    setSelectedEmployees([]);
    setSelectedManager("");
    setManagerSearch("");
    setEmployeeSearch("");
    setEmployees([]);
    setFormError("");
    setIsModalOpen(true);

    if (isManager) {
      fetchEmployees();
    }

    if (isAdmin) {
      fetchManagers();
    }
  }

  function openUpdateModal(project) {
    setEditingProject(project);

    setName(project.name);
    setDescription(project.description || "");

    //preselect the currently assigned manager
    const currentManagerId = project.managerId || project.manager?.id || "";

    setSelectedManager(currentManagerId);

    // reset manager search
    setManagerSearch("");

    //fetching all available managers for admin
    if (isAdmin) {
      fetchManagers();

      // loadine employees belonging to the currently assigened manager
      if (currentManagerId) {
        fetchEmployeesForAdmin(currentManagerId);
      }
    }

    // Preselect employees already assigned to this project when opening Update.
    setSelectedEmployees(
      (project.assignments || [])
        .map((assignment) => assignment.user?.id)
        .filter(Boolean),
    );
    setFormError("");
    setIsModalOpen(true);
  }

  function closeModal() {
    if (saving) return;

    setIsModalOpen(false);
    setEditingProject(null);
    setFormError("");
    setEmployeeSearch("");
  }

  // Open the task modal for the selected project
  function openTaskModal(project) {
    setSelectedProject(project);
    fetchTasks(project.id);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");
    const isEditing = Boolean(editingProject);

    if (!name.trim()) {
      setFormError("Project name is required.");
      return;
    }

    if (!isEditing && !startDate) {
      setFormError("Start date is required.");
      return;
    }

    // The backend expects employeeIds as an array and requires at least one employee.
    if (selectedEmployees.length === 0) {
      setFormError("Please select at least one employee.");
      return;
    }
    // adding a validation for admin
    if (isAdmin && !selectedManager) {
      setFormError("Please select a manager.");
      return;
    }

    try {
      setSaving(true);

      const response = await fetch(
        isEditing ? `/api/projects/${editingProject.id}` : "/api/projects",
        {
          method: isEditing ? "PUT" : "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: name.trim(),
            description: description.trim(),
            employeeIds: selectedEmployees,
            ...(!isEditing && { startDate }),
            ...(isAdmin && { managerId: selectedManager }),
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        const errorMessage =
          (typeof data?.message === "string" && data.message) ||
          (typeof data?.error === "string" && data.error) ||
          (typeof data?.errors === "string" && data.errors) ||
          `Failed to ${isEditing ? "update" : "create"} project`;
        throw new Error(errorMessage);
      }

      setIsModalOpen(false);
      setEditingProject(null);
      setName("");
      setDescription("");
      setStartDate("");
      setSelectedEmployees([]);

      await fetchProjects();
    } catch (err) {
      setFormError(err.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(project) {
    const confirmed = window.confirm(
      `Move "${project.name}" to deleted projects? You can restore or permanently delete it later.`,
    );

    if (!confirmed) return;

    try {
      setDeletingId(project.id);
      setError("");

      const response = await fetch(`/api/projects/${project.id}`, {
        method: "DELETE",
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to delete project");
      }

      await fetchProjects();
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setDeletingId(null);
    }
  }

  async function handleLogout() {
    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Logout failed. Please try again later!");
      }

      dispatch(clearUser());
      navigate("/login", { replace: true });
    } catch (err) {
      console.error("Logout error:", err);
    }
  }

  //updating task functionality
  const handleUpdateTask = async (taskId, taskData) => {
    try {
      setTaskUpdating(true);

      const response = await fetch(
        `/api/tasks/${taskId}`,

        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify(taskData),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to update task!");
      }

      //close the edit form after a successful update.
      setEditingTask(null);

      if (selectedProject) {
        await fetchTasks(selectedProject.id);
        await fetchProjectTaskCounts();
      }
    } catch (error) {
      console.error("Update task error.", error);
      alert(error.message || "Failed to update task");
    } finally {
      setTaskUpdating(false);
    }
  };

  //deleting task functionality
  const handleDeleteTask = async () => {
    try {
      setTaskDeleting(true);

      const response = await fetch(`/api/tasks/${deletingTask.id}`, {
        method: "DELETE",
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to delete task");
      }

      setDeletingTask(null);
      await fetchTasks(selectedProject.id);
      await fetchProjectTaskCounts();
    } catch (error) {
      console.error("Delete task error:", error);
      alert(error.message || "Failed to delete task");
    } finally {
      setTaskDeleting(false);
    }
  };

  //searching employees by the manager to assing project
  const filteredEmployee = employees
    .filter((employee) =>
      `${employee.name || ""} ${employee.email || ""}`
        .toLowerCase()
        .includes(employeeSearch.trim().toLowerCase()),
    )
    .sort((a, b) => a.name.localeCompare(b.name));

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
          <div className="mx-auto flex max-w-375 flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sky-800">
                Workspace
              </p>
              <h1 className="text-2xl font-bold tracking-tight">Projects</h1>
              <p className="text-sm text-slate-500">
                Manage your projects and keep your work organized
              </p>
            </div>

            <label className="flex min-w-55 flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 md:mx-8 md:max-w-sm">
              <Search size={17} className="shrink-0 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search projects..."
                aria-label="Search projects"
                className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
              />
              <select
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="dueDate">Due date</option>
              </select>
            </label>

            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-700">
              <CalendarDays size={17} className="text-sky-800" />
              <span>{today}</span>
            </div>
          </div>

          <nav className="mx-auto mt-4 flex max-w-375 items-center gap-2 md:hidden">
            <Link
              to="/dashboard"
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              Dashboard
            </Link>
            <Link
              to="/projects"
              className="rounded-lg bg-sky-900 px-3 py-2 text-sm font-medium text-white"
            >
              Projects
            </Link>
            <Link
              to="/tasks"
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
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

        <main className="mx-auto max-w-375 px-5 py-6 md:px-8 md:py-8">
          {isManager && (
            <div className="mb-5 flex justify-end md:hidden">
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-2 rounded-xl bg-sky-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-800"
              >
                <Plus size={17} />
                New Project
              </button>
            </div>
          )}

          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-sky-50 text-sky-900">
                <FolderKanban size={22} />
              </span>
              <div>
                <p className="text-sm text-slate-500">Total projects</p>
                <p className="text-2xl font-bold">{projects.length}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {isAdmin && (
                <Link
                  to="/projects/deleted"
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Deleted projects
                </Link>
              )}
              {(isManager || isAdmin) && (
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="hidden items-center gap-2 rounded-xl bg-sky-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-sky-800 md:inline-flex"
                >
                  <Plus size={18} />
                  New project
                </button>
              )}
            </div>
          </div>

          {/* Project list */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold">All projects</h2>
                <p className="mt-1 text-sm text-slate-500">
                  {search
                    ? `${visibleProjects.length} matching projects`
                    : "Your projects and their task progress"}
                </p>
              </div>
            </div>

            {loading ? (
              <p className="py-12 text-center text-slate-500">
                Loading your projects...
              </p>
            ) : error ? (
              <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-800">
                {error}
                <button
                  type="button"
                  onClick={fetchProjects}
                  className="ml-3 font-semibold underline"
                >
                  Try again
                </button>
              </div>
            ) : visibleProjects.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-16 text-center">
                <FolderKanban size={34} className="mx-auto text-slate-300" />
                <h3 className="text-lg font-semibold">No projects yet</h3>
                <p className="mt-2 text-slate-500">
                  {search
                    ? "No projects match your search. Try another name."
                    : "Create your first project to get started."}
                </p>

                {isManager && !search && (
                  <button
                    type="button"
                    onClick={openCreateModal}
                    className="mt-5 rounded-lg bg-sky-900 px-4 py-2 font-semibold text-white hover:bg-sky-800"
                  >
                    Create Project
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                  {visibleProjects.map((project) => (
                    <article
                      key={project.id}
                      className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-1 hover:border-sky-300 hover:shadow-lg"
                    >
                      <div className="mb-5 flex items-start justify-between gap-3">
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-50 text-sky-900">
                          <FolderKanban size={23} />
                        </div>

                        <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold capitalize text-sky-900">
                          {project.status?.toLowerCase() || "Project"}
                        </span>
                      </div>

                      <h3 className="wrap-break-words text-xl font-bold text-slate-900">
                        {project.name}
                      </h3>

                      <p className="mt-2 min-h-12 wrap-break-words text-sm leading-6 text-slate-500">
                        {project.description || "No description added yet."}
                      </p>

                      {formatProjectStartDate(project.startDate) && (
                        <div className="mt-3 flex items-center gap-2 text-sm text-slate-600">
                          <CalendarDays size={15} className="text-slate-400" />
                          <span>
                            Start Date: {formatProjectStartDate(project.startDate)}
                          </span>
                        </div>
                      )}

                      <div className="mt-3">
                        <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Assigned manager
                        </p>
                        <p className="text-sm font-medium text-slate-800">
                          {project.manager?.name || "No manager assigned"}
                        </p>
                      </div>

                      {/* Show every employee assigned to this project. */}
                      <div className="mt-3">
                        <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Assigned employees
                        </p>
                        {project.assignments?.length ? (
                          <div className="flex flex-wrap gap-2">
                            {project.assignments.map((assignment) => (
                              <span
                                key={assignment.id || assignment.user?.id}
                                className="rounded-full border border-sky-100 bg-sky-50 px-2.5 py-1 text-xs text-sky-900"
                              >
                                {assignment.user?.name || "Employee"}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm text-slate-400">
                            No employees assigned
                          </p>
                        )}
                      </div>

                      {taskCountsError ? (
                        <p role="alert" className="mt-4 text-sm text-red-700">
                          Task progress unavailable: {taskCountsError}
                        </p>
                      ) : (
                        <TaskProgress
                          totalTasks={
                            projectTaskCounts[project.id]?.total ?? 0
                          }
                          completedTasks={
                            projectTaskCounts[project.id]?.completed ?? 0
                          }
                        />
                      )}

                      {/* Open task modal */}
                      <button
                        type="button"
                        onClick={() => openTaskModal(project)}
                        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-sky-200 px-3 py-2 text-sm font-semibold text-sky-900 transition hover:bg-sky-50"
                      >
                        View tasks <ArrowRight size={15} />
                      </button>

                      {(isAdmin || isManager) && (
                        <div className="mt-6 flex gap-3 border-t border-slate-100 pt-4">
                          <button
                            type="button"
                            onClick={() => openUpdateModal(project)}
                            className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-900"
                          >
                            Update
                          </button>

                          <button
                            type="button"
                            disabled={deletingId === project.id}
                            onClick={() => handleDelete(project)}
                            className="flex-1 rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {deletingId === project.id
                              ? "Deleting..."
                              : "Delete"}
                          </button>
                        </div>
                      )}
                    </article>
                  ))}
                </div>

                {pagination.totalPages > 1 && (
                  <div className="mt-8 flex items-center justify-center gap-4">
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

      {/* Create / Update Project modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex cursor-pointer items-center justify-center overflow-y-auto bg-slate-950/45 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="project-modal-title"
            className="flex max-h-[calc(100dvh-2rem)] w-full max-w-5xl cursor-auto flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl"
          >
            <div className="flex shrink-0 items-center justify-between px-6 pb-5 pt-6">
              <div>
                <h2 id="project-modal-title" className="text-2xl font-bold">
                  {editingProject ? "Update Project" : "Create Project"}
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {editingProject
                    ? "Make changes to your project."
                    : "Add a new project to your workspace."}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                aria-label="Close modal"
                className="rounded-lg px-3 py-1 text-2xl text-slate-400 hover:bg-slate-100 hover:text-slate-900"
              >
                ×
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex min-h-0 flex-1 flex-col overflow-hidden"
            >
              <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 pb-5">
                {formError && (
                  <p
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                  >
                    {formError}
                  </p>
                )}

                <div>
                  <label
                    htmlFor="project-name"
                    className="mb-2 block text-sm font-medium text-slate-700"
                  >
                    Project Name
                  </label>

                  <input
                    id="project-name"
                    type="text"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Enter project name"
                    maxLength={120}
                    required
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none placeholder:text-slate-400 focus:border-sky-800 focus:bg-white focus:ring-4 focus:ring-sky-900/10"
                  />
                </div>

                {!editingProject && (
                  <div>
                    <label
                      htmlFor="project-start-date"
                      className="mb-2 block text-sm font-medium text-slate-700"
                    >
                      Start Date
                    </label>
                    <input
                      id="project-start-date"
                      type="date"
                      value={startDate}
                      onChange={(event) => setStartDate(event.target.value)}
                      required
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none focus:border-sky-800 focus:bg-white focus:ring-4 focus:ring-sky-900/10"
                    />
                  </div>
                )}

                {isAdmin && (
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Select Manager
                    </label>

                    <input
                      type="text"
                      value={managerSearch}
                      onChange={(event) => setManagerSearch(event.target.value)}
                      placeholder="Search manager by name or email..."
                      className="mb-3 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-sky-800"
                    />

                    <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-3">
                      {managersLoading ? (
                        <p className="text-sm text-slate-500">
                          Loading managers...
                        </p>
                      ) : managersError ? (
                        <p className="text-sm text-red-700">{managersError}</p>
                      ) : filteredManagers.length === 0 ? (
                        <p className="text-sm text-slate-500">
                          No managers found.
                        </p>
                      ) : (
                        filteredManagers.map((manager) => (
                          <label
                            key={manager.id}
                            className={`mb-2 flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
                              selectedManager === manager.id
                                ? "border-sky-800 bg-sky-50 text-sky-900"
                                : "border-slate-200 bg-white"
                            }`}
                          >
                            <input
                              type="radio"
                              name="projectManager"
                              checked={selectedManager === manager.id}
                              onChange={() => {
                                setSelectedManager(manager.id);
                                setSelectedEmployees([]);
                                setEmployeeSearch("");
                                fetchEmployeesForAdmin(manager.id);
                              }}
                              className="accent-sky-800"
                            />

                            <span>
                              {manager.name} ({manager.email})
                            </span>
                          </label>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* Multiple employee assignment: each checkbox adds/removes one employee ID. */}
                {(isManager || isAdmin) && (
                  <div>
                    {isAdmin && !selectedManager ? (
                      <p className="text-sm text-slate-500">
                        Please select a manager first to view their employees.
                      </p>
                    ) : (
                      <div className="mb-2 flex items-center justify-between">
                        <p className="block text-sm font-medium text-slate-700">
                          Assign to Employees
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            isAdmin
                              ? fetchEmployeesForAdmin(selectedManager)
                              : fetchEmployees()
                          }
                          disabled={employeesLoading}
                          className="text-sm font-medium text-sky-800 hover:text-sky-950 disabled:cursor-wait disabled:opacity-50"
                        >
                          {/* {employeesLoading ? "Refreshing..." : "Refresh list"} */}
                        </button>
                      </div>
                    )}
                    {/* Employee search  */}

                    <input
                      type="text"
                      value={employeeSearch}
                      onChange={(event) =>
                        setEmployeeSearch(event.target.value)
                      }
                      placeholder="Search employee by their name or email..."
                      className="mb-3 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-sky-800 focus:ring-4 focus:ring-sky-900/10"
                    />

                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      {employeesLoading ? (
                        <p className="text-sm text-slate-500">
                          Loading employees...
                        </p>
                      ) : employeesError ? (
                        <p role="alert" className="text-sm text-red-700">
                          {employeesError}
                        </p>
                      ) : employees.length === 0 ? (
                        <p className="text-sm text-slate-500">
                          No employees found.
                        </p>
                      ) : // ) : employeeSearch.trim() === "" ? (
                      //   <p className="text-sm text-slate-500">
                      //     Search by employee name or email to find employees.
                      //   </p>
                      filteredEmployee.length === 0 ? (
                        <p className="text-sm text-slate-500">
                          No matching employees found.
                        </p>
                      ) : (
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                          {filteredEmployee.map((employee) => (
                            <label
                              key={employee.id}
                              className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition ${
                                selectedEmployees.includes(employee.id)
                                  ? "border-sky-800 bg-sky-50 text-sky-900"
                                  : "border-slate-200 bg-white text-slate-700 hover:border-sky-400"
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={selectedEmployees.includes(
                                  employee.id,
                                )}
                                onChange={(event) => {
                                  setSelectedEmployees((current) =>
                                    event.target.checked
                                      ? [...current, employee.id]
                                      : current.filter(
                                          (id) => id !== employee.id,
                                        ),
                                  );
                                }}
                                className="accent-sky-800"
                              />

                              <span>{employee.name}</span>
                            </label>
                          ))}
                        </div>
                      )}
                    </div>
                    <p className="mt-2 text-xs text-slate-500">
                      Select one or more employees for this project.
                    </p>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="project-description"
                    className="mb-2 block text-sm font-medium text-slate-700"
                  >
                    Description
                  </label>

                  <textarea
                    id="project-description"
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder="Describe your project (optional)"
                    rows={4}
                    className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none placeholder:text-slate-400 focus:border-sky-800 focus:bg-white focus:ring-4 focus:ring-sky-900/10"
                  />
                </div>

              </div>

              <div className="flex shrink-0 justify-end gap-3 border-t border-slate-100 px-6 py-4">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-sky-900 px-5 py-2.5 font-semibold text-white transition hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingProject
                      ? "Save Changes"
                      : "Create Project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Task modal for the selected project */}
      {selectedProject && (
        <div
          className="fixed inset-0 z-50 flex cursor-pointer items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedProject(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="task-modal-title"
            className="flex h-[calc(100vh-2rem)] max-h-225 w-full max-w-3xl cursor-auto flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl"
          >
            {/* Task modal header */}
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-sky-800">
                  Project tasks
                </p>

                <h2 id="task-modal-title" className="mt-1 text-2xl font-bold">
                  {selectedProject.name}
                </h2>

                <p className="mt-2 text-sm text-slate-500">
                  Manage tasks for this project.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                aria-label="Close task modal"
                className="rounded-lg px-3 py-2 text-slate-400 hover:bg-slate-100 hover:text-slate-900"
              >
                ×
              </button>
            </div>

            {/* Task actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-5">
              <p className="text-sm text-slate-500">Tasks for this project</p>

              {(isManager || isAdmin) && (
                <button
                  type="button"
                  onClick={() => setIsTaskFormOpen(true)}
                  className="rounded-lg bg-sky-900 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800"
                >
                  + Create New Task
                </button>
              )}
            </div>

            {(isManager || isAdmin) && isTaskFormOpen ? (
              <CreateTask
                onClose={() => setIsTaskFormOpen(false)}
                onSubmit={handleCreateTask}
                saving={taskSaving}
                employees={
                  selectedProject.assignments?.map(
                    (assignment) => assignment.user,
                  ) || []
                }
              />
            ) : (
              /* Task list will be connected to the API next */
              <div className="min-h-0 flex-1 overflow-y-auto py-6">
                {tasksLoading ? (
                  <p className="text-center text-slate-500">Loading tasks...</p>
                ) : tasksError ? (
                  <p className="text-center text-red-700"> {tasksError} </p>
                ) : tasks.length === 0 ? (
                  <p className="py-8 text-center text-slate-500">
                    No tasks found for this project!
                  </p>
                ) : (
                  <>
                    <ViewTask
                      tasks={tasks}
                      tasksLoading={tasksLoading}
                      tasksError={tasksError}
                      isManager={isManager}
                      canEditTasks={isManager || isAdmin}
                      canDeleteTasks={isManager || isAdmin}
                      onStatusChange={handleStatusChange}
                      onEditTask={(task) => setEditingTask(task)}
                      onDeleteTask={(task) => setDeletingTask(task)}
                      onTaskStatusUpdated={(taskId, status) =>
                        setTasks((currentTasks) =>
                          currentTasks.map((task) =>
                            task.id === taskId ? { ...task, status } : task,
                          ),
                        )
                      }
                    />

                    {(isManager || isAdmin) && edititingTask && (
                      <UpdateTask
                        task={edititingTask}
                        onClose={() => setEditingTask(null)}
                        onSubmit={handleUpdateTask}
                        saving={taskUpdating}
                        employees={
                          selectedProject?.assignments?.map(
                            (assignment) => assignment.user,
                          ) || []
                        }
                      />
                    )}

                    {(isManager || isAdmin) && deletingTask && (
                      <DeleteTask
                        task={deletingTask}
                        onClose={() => setDeletingTask(null)}
                        onConfirm={handleDeleteTask}
                        deleting={taskDeleting}
                      />
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
