import { useEffect, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useParams, Link, useNavigate } from "react-router-dom";
import { clearUser } from "../redux/authSlice";
import Sidebar from "./Sidebar";
import useSidebarCollapsed from "./useSidebarCollapsed";
import {
  CalendarDays,
  ClipboardList,
  FolderKanban,
  Mail,
  Users,
} from "lucide-react";

const roleBadgeStyles = {
  ADMIN: "bg-violet-100 text-violet-800",
  MANAGER: "bg-sky-100 text-sky-800",
  EMPLOYEE: "bg-emerald-100 text-emerald-800",
};

const roleLabels = {
  ADMIN: "Admin",
  MANAGER: "Manager",
  EMPLOYEE: "Employee",
};

const projectStatusStyles = {
  PLANNED: "bg-slate-100 text-slate-700",
  ACTIVE: "bg-sky-100 text-sky-800",
  COMPLETED: "bg-emerald-100 text-emerald-800",
};

const taskStatusStyles = {
  TODO: "bg-slate-100 text-slate-700",
  IN_PROGRESS: "bg-sky-100 text-sky-800",
  COMPLETED: "bg-emerald-100 text-emerald-800",
};

function formatDetailDate(value) {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export default function AdminUserDetailsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [userDetails, setUserDetails] = useState(null);

  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editRole, setEditRole] = useState("");
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState("");
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [unlocking, setUnlocking] = useState(false);
  const [unlockError, setUnlockError] = useState("");
  const [showUnlockModal, setShowUnlockModal] = useState(false);
  const [unlockSuccess, setUnlockSuccess] = useState("");

  // const [deleting,setDeleting] = useState(false);
  // const [deleteError, setDeleteError] = useState("");

  //fetching the assigned managers for the edit employees
  const [managers, setManagers] = useState([]); // store all the managers from the db
  const [selectedManagers, setSelectedManagers] = useState([]); // store selected the manager's id
  const [managerSearch, setManagerSearch] = useState("");

  const [allEmployees, setAllEmployees] = useState([]);
  const [selectedEmployees, setSelectedEmployees] = useState([]);
  const [employeeSearch, setEmployeeSearch] = useState("");

  const user = useSelector((state) => state.auth.user);
  const { collapsed: sidebarCollapsed, toggleSidebar } = useSidebarCollapsed();
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const projects = new Map();

  for (const project of [
    ...(userDetails?.projectAssignments || []).map(
      (assignment) => assignment.project,
    ),
    ...(userDetails?.managedProjects || []),
    ...(userDetails?.createdProjects || []),
  ]) {
    if (project?.id) projects.set(project.id, project);
  }

  useEffect(() => {
    const fetchUserDetails = async () => {
      try {
        const response = await fetch(`/api/users/${id}`, {
          credentials: "include",
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Failed to fetch user details");
        }

        setUserDetails(result.user);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchUserDetails();
  }, [id]);

  //useEffect to fetch the managers list

  useEffect(() => {
    const fetchManagers = async () => {
      try {
        const response = await fetch("/api/users", {
          credentials: "include",
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Failed to fetch managers");
        }

        const managerList = result.users.filter(
          (user) => user.role === "MANAGER",
        );

        setManagers(managerList);

        // fetching the employee list
        const employeeList = result.users.filter(
          (user) => user.role === "EMPLOYEE",
        );

        setAllEmployees(employeeList);
      } catch (error) {
        console.error("Fetch managers error:", error);
      }
    };
    fetchManagers();
  }, []);

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });
    } finally {
      dispatch(clearUser());
      navigate("/login");
    }
  };

  const handleEdit = () => {
    setEditName(userDetails.name);
    setEditEmail(userDetails.email);
    setEditRole(userDetails.role);
    setEditError("");
    setManagerSearch("");
    setEmployeeSearch("");

    setSelectedManagers(
      userDetails.managerAssignments?.map(
        (assignment) => assignment.manager.id,
      ) || [],
    );

    setIsEditing(true);

    setSelectedEmployees(
      userDetails.employeeAssignments?.map(
        (assignment) => assignment.employee.id,
      ) || [],
    );
  };

  const handleEmployeeChange = (employeeId) => {
    setSelectedEmployees((prev) =>
      prev.includes(employeeId)
        ? prev.filter((id) => id !== employeeId)
        : [...prev, employeeId],
    );
  };

  //manager selection handler
  // if the manager is already selected -> uncheck krne pe ID remove hogi
  // if not selected then id add hogi

  const handleManagerChange = (managerId) => {
    setSelectedManagers((prev) =>
      prev.includes(managerId)
        ? prev.filter((id) => id !== managerId)
        : [...prev, managerId],
    );
  };

  const filteredManagers = managers.filter((manager) =>
    manager.name.toLowerCase().startsWith(managerSearch.trim().toLowerCase()),
  );

  const filteredEmployees = allEmployees.filter((employee) =>
    employee.name.toLowerCase().startsWith(employeeSearch.trim().toLowerCase()),
  );

  // const handleCancelEdit = () => {
  //   setIsEditing(false);
  //   setEditError("");
  // }

  const handleUpdateUser = async (event) => {
    event.preventDefault();
    setEditError("");

    if (!editName.trim() || !editEmail.trim()) {
      setEditError("Name and email are required.");
      return;
    }

    try {
      setSaving(true);

      const managerIds = editRole === "EMPLOYEE" ? selectedManagers : [];

      const response = await fetch(`/api/users/${id}`, {
        method: "PUT",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: editName.trim(),
          email: editEmail.trim(),
          role: editRole,
          managerIds,
          employeeIds: editRole === "MANAGER" ? selectedEmployees : [],
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to update user");
      }

      setUserDetails((prev) => ({
        ...prev,
        ...result.user,
      }));

      setIsEditing(false);
    } catch (err) {
      setEditError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteUser = async () => {
    setDeleteError("");

    try {
      setDeleting(true);

      const response = await fetch(`/api/users/${id}`, {
        method: "DELETE",
        credentials: "include",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to delete user");
      }

      setShowDeleteModal(false);
      navigate("/users", {
        state: {
          successMessage:
            result.message || `${userDetails.name} was soft-deleted.`,
        },
      });
    } catch (err) {
      setDeleteError(err.message || "Failed to delete user");
    } finally {
      setDeleting(false);
    }
  };

  const handleUnlockUser = async () => {
    setUnlockError("");
    setUnlockSuccess("");

    try {
      setUnlocking(true);
      const response = await fetch(`/api/users/${id}/unlock`, {
        method: "PATCH",
        credentials: "include",
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to unlock employee account");
      }

      setUserDetails((prev) => ({
        ...prev,
        loginStatus: "Active",
      }));
      setShowUnlockModal(false);
      setUnlockSuccess("Employee account unlocked successfully.");
    } catch (err) {
      setUnlockError(err.message || "Failed to unlock employee account");
    } finally {
      setUnlocking(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f7fb] text-slate-900">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggle={toggleSidebar}
        onLogout={handleLogout}
        role={user?.role}
      />

      <main
        className={`min-h-screen bg-[#f5f7fb] p-5 transition-[margin-left] duration-300 ease-in-out md:p-10 ${
          sidebarCollapsed ? "md:ml-20" : "md:ml-72"
        }`}
      >
        <div className="mx-auto max-w-6xl">
        <Link
          to="/users"
          className="text-sm font-medium text-sky-800 hover:underline"
        >
          Back to Users
        </Link>

        <div className="mt-5">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sky-800">
            User management
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            User Details
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Account information, associations, projects, and tasks.
          </p>
        </div>

        {loading ? (
          <p className="mt-6 text-slate-500">Loading user details...</p>
        ) : error ? (
          <p className="mt-6 text-red-600">{error}</p>
        ) : userDetails ? (
          <div className="mt-7 space-y-5">
            <section className="flex flex-col gap-5 rounded-2xl border border-slate-200 bg-linear-to-r from-white to-sky-50 p-5 shadow-sm sm:flex-row sm:items-center sm:p-7">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-sky-900 text-2xl font-bold text-white shadow-sm">
                {userDetails.name?.trim()?.charAt(0)?.toUpperCase() || "U"}
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="wrap-break-words text-2xl font-bold tracking-tight text-slate-900">
                  {userDetails.name}
                </h2>
                <p className="mt-1 flex items-center gap-2 break-all text-sm text-slate-600">
                  <Mail size={15} className="shrink-0 text-slate-400" />
                  {userDetails.email}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      roleBadgeStyles[userDetails.role] ||
                      "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {roleLabels[userDetails.role] || userDetails.role}
                  </span>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      userDetails.deletedAt
                        ? "bg-red-100 text-red-800"
                        : "bg-emerald-100 text-emerald-800"
                    }`}
                  >
                    {userDetails.deletedAt ? "Deleted" : "Active"}
                  </span>
                  <span className="flex items-center gap-1 text-xs text-slate-500">
                    <CalendarDays size={14} />
                    Joined {formatDetailDate(userDetails.createdAt)}
                  </span>
                </div>
              </div>
              {!isEditing && (
                <div className="flex flex-wrap gap-2 sm:justify-end">
                  <button
                    type="button"
                    onClick={() => setShowDeleteModal(true)}
                    className="rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50"
                  >
                    Delete User
                  </button>
                  <button
                    type="button"
                    onClick={handleEdit}
                    className="rounded-lg bg-sky-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-800"
                  >
                    Edit User
                  </button>
                </div>
              )}
            </section>

            {!isEditing ? (
              <>
                <div className="grid gap-5 lg:grid-cols-2">
                  <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="mb-4 flex items-center gap-2">
                      <Users size={18} className="text-sky-800" />
                      <h3 className="font-semibold text-slate-900">
                        Account details
                      </h3>
                    </div>
                    <dl className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                          Full name
                        </dt>
                        <dd className="mt-1 wrap-break-words font-medium text-slate-800">
                          {userDetails.name}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                          Email address
                        </dt>
                        <dd className="mt-1 break-all font-medium text-slate-800">
                          {userDetails.email}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                          Role
                        </dt>
                        <dd className="mt-1">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                              roleBadgeStyles[userDetails.role] ||
                              "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {roleLabels[userDetails.role] || userDetails.role}
                          </span>
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                          Account status
                        </dt>
                        <dd className="mt-1">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                              userDetails.deletedAt
                                ? "bg-red-100 text-red-800"
                                : "bg-emerald-100 text-emerald-800"
                            }`}
                          >
                            {userDetails.deletedAt ? "Deleted" : "Active"}
                          </span>
                        </dd>
                      </div>
                      {userDetails.role === "EMPLOYEE" && (
                        <div>
                          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                            Login status
                          </dt>
                          <dd className="mt-1">
                            <span
                              className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                                userDetails.loginStatus === "Locked"
                                  ? "bg-red-100 text-red-800"
                                  : "bg-emerald-100 text-emerald-800"
                              }`}
                            >
                              {userDetails.loginStatus === "Locked"
                                ? "Locked"
                                : "Active"}
                            </span>
                          </dd>
                        </div>
                      )}
                    </dl>
                    {unlockSuccess && (
                      <p className="mt-4 text-sm text-emerald-700">
                        {unlockSuccess}
                      </p>
                    )}
                    {user?.role === "ADMIN" &&
                      userDetails.role === "EMPLOYEE" &&
                      userDetails.loginStatus === "Locked" && (
                        <div className="mt-4">
                          <button
                            type="button"
                            onClick={() => {
                              setUnlockError("");
                              setUnlockSuccess("");
                              setShowUnlockModal(true);
                            }}
                            disabled={unlocking}
                            className="rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {unlocking ? "Unlocking..." : "Unlock Account"}
                          </button>
                          {unlockError && (
                            <p className="mt-2 text-sm text-red-600">
                              {unlockError}
                            </p>
                          )}
                        </div>
                      )}
                  </section>

                  <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="mb-4 flex items-center gap-2">
                      <Users size={18} className="text-sky-800" />
                      <h3 className="font-semibold text-slate-900">
                        {userDetails.role === "MANAGER"
                          ? "Assigned employees"
                          : "Assigned managers"}
                      </h3>
                    </div>
                    {userDetails.role === "MANAGER" ? (
                      userDetails.employeeAssignments?.length ? (
                        <ul className="divide-y divide-slate-100">
                          {userDetails.employeeAssignments.map(
                            ({ employee }) => (
                              <li
                                key={employee.id}
                                className="py-3 first:pt-0 last:pb-0"
                              >
                                <p className="font-medium text-slate-800">
                                  {employee.name}
                                </p>
                                <p className="mt-0.5 break-all text-sm text-slate-500">
                                  {employee.email}
                                </p>
                              </li>
                            ),
                          )}
                        </ul>
                      ) : (
                        <p className="text-sm text-slate-500">
                          No employees assigned.
                        </p>
                      )
                    ) : userDetails.role === "EMPLOYEE" ? (
                      userDetails.managerAssignments?.length ? (
                        <ul className="divide-y divide-slate-100">
                          {userDetails.managerAssignments.map(({ manager }) => (
                            <li
                              key={manager.id}
                              className="py-3 first:pt-0 last:pb-0"
                            >
                              <p className="font-medium text-slate-800">
                                {manager.name}
                              </p>
                              <p className="mt-0.5 break-all text-sm text-slate-500">
                                {manager.email}
                              </p>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-slate-500">
                          No managers assigned.
                        </p>
                      )
                    ) : (
                      <p className="text-sm text-slate-500">
                        No manager or employee associations for this account.
                      </p>
                    )}
                  </section>

                  <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="mb-4 flex items-center gap-2">
                      <FolderKanban size={18} className="text-sky-800" />
                      <h3 className="font-semibold text-slate-900">
                        Projects
                      </h3>
                    </div>
                    {projects.size ? (
                      <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
                        {Array.from(projects.values()).map((project) => (
                          <li
                            key={project.id}
                            className="py-3 first:pt-0 last:pb-0"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="wrap-break-words font-medium text-slate-800">
                                  {project.name}
                                </p>
                                {project.description && (
                                  <p className="mt-1 line-clamp-2 text-sm text-slate-500">
                                    {project.description}
                                  </p>
                                )}
                              </div>
                              <span
                                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                                  projectStatusStyles[project.status] ||
                                  "bg-slate-100 text-slate-700"
                                }`}
                              >
                                {project.status}
                              </span>
                            </div>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-slate-500">
                        No project associations.
                      </p>
                    )}
                  </section>

                  <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="mb-4 flex items-center gap-2">
                      <ClipboardList size={18} className="text-sky-800" />
                      <h3 className="font-semibold text-slate-900">Tasks</h3>
                    </div>
                    {userDetails.tasks?.length ? (
                      <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
                        {userDetails.tasks.map((task) => (
                          <li key={task.id} className="py-3 first:pt-0 last:pb-0">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="wrap-break-words font-medium text-slate-800">
                                  {task.title}
                                </p>
                                <p className="mt-1 text-sm text-slate-500">
                                  {task.project?.name || "Project"} ·{" "}
                                  {task.priority || "MEDIUM"}
                                  {task.dueDate &&
                                    ` · Due ${formatDetailDate(task.dueDate)}`}
                                </p>
                              </div>
                              <span
                                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                                  taskStatusStyles[task.status] ||
                                  "bg-slate-100 text-slate-700"
                                }`}
                              >
                                {task.status?.replaceAll("_", " ")}
                              </span>
                            </div>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-slate-500">
                        No assigned tasks.
                      </p>
                    )}
                  </section>
                </div>
              </>
            ) : (
              <form onSubmit={handleUpdateUser} className="space-y-5">
                <div>
                  <label className="text-sm text-slate-600">Full Name</label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    required
                    className="mt-1 w-full rounded-lg border border-slate-300 p-3"
                  />
                </div>

                <div>
                  <label className="text-sm text-slate-600">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    required
                    className="mt-1 w-full rounded-lg border border-slate-300 p-3"
                  />
                </div>

                <div>
                  <label className="text-sm text-slate-600">Role</label>
                  <select
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 p-3"
                  >
                    <option value="MANAGER">Manager</option>
                    <option value="EMPLOYEE">Employee</option>
                  </select>

                  {editRole === "EMPLOYEE" && (
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-700">
                        Assigned Managers
                      </label>

                      <input
                        type="text"
                        value={managerSearch}
                        onChange={(event) =>
                          setManagerSearch(event.target.value)
                        }
                        placeholder="Search managers by name..."
                        aria-label="Search managers by name"
                        className="mb-3 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-sky-800 focus:ring-4 focus:ring-sky-900/10"
                      />

                      <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-3">
                        {managers.length === 0 ? (
                          <p className="text-sm text-slate-500">
                            No managers available.
                          </p>
                        ) : filteredManagers.length === 0 ? (
                          <p className="text-sm text-slate-500">
                            No matching managers found.
                          </p>
                        ) : (
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {filteredManagers.map((manager) => (
                              <label
                                key={manager.id}
                                className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition ${
                                  selectedManagers.includes(manager.id)
                                    ? "border-sky-800 bg-sky-50 text-sky-900"
                                    : "border-slate-200 bg-white text-slate-700 hover:border-sky-400"
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={selectedManagers.includes(
                                    manager.id,
                                  )}
                                  onChange={() =>
                                    handleManagerChange(manager.id)
                                  }
                                  className="accent-sky-800"
                                />
                                <span>{manager.name}</span>
                              </label>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {editRole === "MANAGER" && (
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-700">
                        Assigned Employees
                      </label>

                      <input
                        type="text"
                        value={employeeSearch}
                        onChange={(event) =>
                          setEmployeeSearch(event.target.value)
                        }
                        placeholder="Search employees by name..."
                        aria-label="Search employees by name"
                        className="mb-3 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-sky-800 focus:ring-4 focus:ring-sky-900/10"
                      />

                      <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-3">
                        {allEmployees.length === 0 ? (
                          <p className="text-sm text-slate-500">
                            No employees available.
                          </p>
                        ) : filteredEmployees.length === 0 ? (
                          <p className="text-sm text-slate-500">
                            No matching employees found.
                          </p>
                        ) : (
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {filteredEmployees.map((employee) => (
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
                                  onChange={() =>
                                    handleEmployeeChange(employee.id)
                                  }
                                  className="accent-sky-800"
                                />
                                <span>{employee.name}</span>
                              </label>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                  {editError && (
                    <p className="text-sm text-red-600">{editError}</p>
                  )}
                </div>

                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    disabled={saving}
                    className="rounded-lg border border-slate-300 px-5 py-2 text-sm hover:bg-slate-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {saving ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </form>
            )}
            {showDeleteModal && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
                  <h2 className="text-xl font-semibold text-gray-600">
                    Confirm Deleting User
                  </h2>

                  <p className="mt-3 text-sm text-gray-600">
                    This will remove {userDetails.name}'s login access. The
                    account can be restored later from Deleted Users.
                  </p>

                  {userDetails.role === "EMPLOYEE" && (
                    <p className="mt-3 text-sm text-gray-600">
                      Existing project assignments and manager associations
                      will be removed, and incomplete tasks will become
                      unassigned. Completed task history will be preserved,
                      including the employee's name.
                    </p>
                  )}

                  <p className="mt-2 text-sm font-medium text-gray-800">
                    {userDetails.name} ({userDetails.role})
                  </p>

                  {deleteError && (
                    <p className="mt-3 text-sm text-red-600">{deleteError}</p>
                  )}

                  <div className="mt-6 flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setShowDeleteModal(false);
                        setDeleteError("");
                      }}
                      disabled={deleting}
                      className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
                    >
                      Cancel
                    </button>

                    <button
                      type="button"
                      onClick={handleDeleteUser}
                      disabled={deleting}
                      className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
                    >
                      {deleting ? "deleting..." : " Delete"}
                    </button>
                  </div>
                </div>
              </div>
            )}
            {showUnlockModal && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
                  <h2 className="text-xl font-semibold text-gray-800">
                    Unlock Employee Account?
                  </h2>

                  <p className="mt-3 text-sm text-gray-600">
                    Are you sure you want to unlock this employee's account?
                  </p>

                  {unlockError && (
                    <p className="mt-3 text-sm text-red-600">{unlockError}</p>
                  )}

                  <div className="mt-6 flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setShowUnlockModal(false);
                        setUnlockError("");
                      }}
                      disabled={unlocking}
                      className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
                    >
                      Cancel
                    </button>

                    <button
                      type="button"
                      onClick={handleUnlockUser}
                      disabled={unlocking}
                      className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
                    >
                      {unlocking ? "Unlocking..." : "Yes, Unlock"}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : null}
        </div>
      </main>
    </div>
  );
}
