import { useCallback, useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { clearUser } from "../redux/authSlice";
import {
  ArrowRight,
  CalendarDays,
  Check,
  FolderKanban,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Plus,
  Search,
  SquareKanban,
} from "lucide-react";
import ViewTask from "./tasksPage/ViewTask";
import CreateTask from "./tasksPage/CreateTask";
import TaskProgress from "./tasksPage/TaskProgress";
import UpdateTask from "./tasksPage/UpdateTask";
import DeleteTask from "./tasksPage/DeleteTask";

export default function ProjectPage() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [employeesLoading, setEmployeesLoading] = useState(false);
  const [employeesError, setEmployeesError] = useState("");
  // Store all selected employee IDs because one project can have multiple assignees.
  const [selectedEmployees, setSelectedEmployees] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [tasks, setTasks] = useState([]); // store the fetched tasks
  const [tasksLoading, setTasksLoading] = useState(false); //will check the task loading status
  const [isTaskFormOpen, setIsTaskFormOpen] = useState(false);
  const [tasksError, setTasksError] = useState("");
  const [taskSaving, setTaskSaving] = useState(false);
  const [projectTaskCounts, setProjectTaskCounts] = useState({});
  const [search, setSearch] = useState("");

  //to update the task
  const [edititingTask, setEditingTask] = useState(null);
  const [taskUpdating, setTaskUpdating] = useState(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [formError, setFormError] = useState("");

  //to delete the task
  const [deletingTask, setDeletingTask] = useState(null);
  const [taskDeleting, setTaskDeleting] = useState(false);

  const user = useSelector((state) => state.auth.user); // now this page will directly take the details from the react redux store
  const isManager = user?.role === "MANAGER";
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

  const fetchProjects = useCallback(async () => {
    try {
      const response = await fetch("/api/projects", {
        method: "GET",
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch projects");
      }

      setError("");
      setProjects(data.projects || []);
      await fetchProjectTaskCounts(); // for the bar progress
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const fetchEmployees = useCallback(async () => {
    setEmployeesLoading(true);
    setEmployeesError("");

    try {
      const response = await fetch("/api/projects/employees", {
        method: "GET",
        credentials: "include",
      });
      const result = await response.json();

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

  async function fetchProjectTaskCounts() {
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
      setProjectTaskCounts({});
    }
  }

  function openCreateModal() {
    setEditingProject(null);
    setName("");
    setDescription("");
    setSelectedEmployees([]);
    setFormError("");
    setIsModalOpen(true);
    fetchEmployees();
  }

  function openUpdateModal(project) {
    setEditingProject(project);
    setName(project.name);
    setDescription(project.description || "");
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
  }

  // Open the task modal for the selected project
  function openTaskModal(project) {
    setSelectedProject(project);
    fetchTasks(project.id);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");

    if (!name.trim()) {
      setFormError("Project name is required.");
      return;
    }

    // The backend expects employeeIds as an array and requires at least one employee.
    if (selectedEmployees.length === 0) {
      setFormError("Please select at least one employee.");
      return;
    }

    try {
      setSaving(true);

      const isEditing = Boolean(editingProject);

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
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
            `Failed to ${isEditing ? "update" : "create"} project`,
        );
      }

      setIsModalOpen(false);
      setEditingProject(null);
      setName("");
      setDescription("");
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
      `Are you sure you want to delete "${project.name}"?`,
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
    } catch (error) {
      console.error("Delete task error:", error);
      alert(error.message || "Failed to delete task");
    } finally {
      setTaskDeleting(false);
    }
  };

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
        <header className="sticky top-0 z-10 border-b border-slate-200/80 bg-white/90 px-5 py-4 backdrop-blur md:px-8">
          <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sky-800">
                Workspace
              </p>
              <h1 className="text-2xl font-bold tracking-tight">Projects</h1>
              <p className="text-sm text-slate-500">
                Manage your projects and keep your work organized
              </p>
            </div>

            <label className="flex min-w-[220px] flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 md:mx-8 md:max-w-sm">
              <Search size={17} className="shrink-0 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search projects..."
                aria-label="Search projects"
                className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
              />
            </label>

            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-700">
              <CalendarDays size={17} className="text-sky-800" />
              <span>{today}</span>
            </div>
          </div>

          <nav className="mx-auto mt-4 flex max-w-[1500px] items-center gap-2 md:hidden">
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
            <button
              type="button"
              onClick={handleLogout}
              className="ml-auto rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              Log out
            </button>
          </nav>
        </header>

        <main className="mx-auto max-w-[1500px] px-5 py-6 md:px-8 md:py-8">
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
            {isManager && (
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

                  <TaskProgress
                    totalTasks={projectTaskCounts[project.id]?.total ?? 0}
                    completedTasks={
                      projectTaskCounts[project.id]?.completed ?? 0
                    }
                  />

                  {/* Open task modal */}
                  <button
                    type="button"
                    onClick={() => openTaskModal(project)}
                    className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-sky-200 px-3 py-2 text-sm font-semibold text-sky-900 transition hover:bg-sky-50"
                  >
                    View tasks <ArrowRight size={15} />
                  </button>

                  {isManager && (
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
                        {deletingId === project.id ? "Deleting..." : "Delete"}
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
        </main>
      </div>

      {/* Create / Update Project modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="project-modal-title"
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl"
          >
            <div className="mb-6 flex items-center justify-between">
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

            <form onSubmit={handleSubmit} className="space-y-5">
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

              {/* Multiple employee assignment: each checkbox adds/removes one employee ID. */}
              {isManager && (
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <p className="block text-sm font-medium text-slate-700">
                      Assign to Employees
                    </p>
                    <button
                      type="button"
                      onClick={fetchEmployees}
                      disabled={employeesLoading}
                      className="text-sm font-medium text-sky-800 hover:text-sky-950 disabled:cursor-wait disabled:opacity-50"
                    >
                      {employeesLoading ? "Refreshing..." : "Refresh list"}
                    </button>
                  </div>

                  <div className="max-h-44 space-y-2 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-3">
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
                        No employees found. Register an account with the
                        Employee role, then refresh this list.
                      </p>
                    ) : (
                      employees.map((employee) => (
                        <label
                          key={employee.id}
                          className="flex cursor-pointer items-start gap-3 rounded-lg p-2 hover:bg-white"
                        >
                          <input
                            type="checkbox"
                            checked={selectedEmployees.includes(employee.id)}
                            onChange={(event) => {
                              setSelectedEmployees((current) =>
                                event.target.checked
                                  ? [...current, employee.id]
                                  : current.filter((id) => id !== employee.id),
                              );
                            }}
                            className="mt-1 accent-sky-800"
                          />
                          <span>
                            <span className="block text-sm text-slate-800">
                              {employee.name}
                            </span>
                            <span className="block text-xs text-slate-500">
                              {employee.email}
                            </span>
                          </span>
                        </label>
                      ))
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

              {formError && (
                <p role="alert" className="text-sm text-red-700">
                  {formError}
                </p>
              )}

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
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
            className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl"
          >
            {/* Task modal header */}
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-sky-800">Project tasks</p>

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

              {isManager && (
                <button
                  type="button"
                  onClick={() => setIsTaskFormOpen(true)}
                  className="rounded-lg bg-sky-900 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800"
                >
                  + Create New Task
                </button>
              )}
            </div>

            {isManager && isTaskFormOpen && (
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
            )}

            {/* Task list will be connected to the API next */}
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
                    onStatusChange={handleStatusChange}
                    onEditTask={(task) => setEditingTask(task)}
                    onDeleteTask={(task) => setDeletingTask(task)}
                  />

                  {isManager && edititingTask && (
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

                  {isManager && deletingTask && (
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
          </div>
        </div>
      )}
    </div>
  );
}