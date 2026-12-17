import { useEffect, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useNavigate, Link, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import useSidebarCollapsed from "./useSidebarCollapsed";

const AdminUserManagementPage = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    role: "EMPLOYEE",
    managerIds: [],
  });

  // const [page, setPage] = useState(1); // tracks the current page
  // const [pagination, setPagination] = useState({}); //store the pagination info received from the backend

  //filter only managers
  const managers = users.filter((user) => user.role === "MANAGER");
  const navigate = useNavigate();
  const location = useLocation();
  const user = useSelector((state) => state.auth.user);
  const { collapsed: sidebarCollapsed, toggleSidebar } = useSidebarCollapsed();
  const dispatch = useDispatch();
  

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
  

  const handleCreateUser = async (e) => {
    e.preventDefault();

    //name validation 
    if(!formData.name.trim() || formData.name.trim().length < 3) {
      alert("Name must be at least 3 characters long.");
      return;
    }

    //Password validation
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s])\S{8,}$/;

    if(!passwordRegex.test(formData.password)) {
      alert(
        "Password must be at least 8 characters and include uppercase, lowercase, number and special character."
      );
      return;
    }

    try {
      const response = await fetch("/api/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(formData),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to create user");
      }

      alert("User created Successfully!");

      setFormData({
        name: "",
        email: "",
        password: "",
        role: "EMPLOYEE",
        managerIds: [],
      });

      setShowForm(false);

      //Refresh users list

      const userResponse = await fetch("/api/users", {
        credentials: "include",
      });

      const userResult = await userResponse.json();

      if (userResponse.ok) {
        setUsers(userResult.users);
      }
    } catch (error) {
      alert(error.message);
    }
  };

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const response = await fetch("/api/users", {
          credentials: "include",
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Failed to fetch users");
        }

        setUsers(result.users);
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f5f7fb] p-6 text-slate-500 md:p-10">
        Loading users...
      </div>
    );
  }
  if (error) {
    return (
      <div className="min-h-screen bg-[#f5f7fb] p-6 md:p-10">
        {location.state?.successMessage && (
          <p
            role="status"
            className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
          >
            {location.state.successMessage}
          </p>
        )}
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f7fb] text-slate-900">
          <Sidebar
            collapsed={sidebarCollapsed}
            onToggle={toggleSidebar}
            onLogout={handleLogout}
            role={user?.role}
          />
    <main
      className={`min-h-screen bg-[#f5f7fb] p-5 text-slate-900 transition-[margin-left] duration-300 ease-in-out sm:p-6 md:p-10 ${
        sidebarCollapsed ? "md:ml-20" : "md:ml-72"
      }`}
    >
      <div className="mx-auto max-w-[1500px]">
        {location.state?.successMessage && (
          <p
            role="status"
            className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
          >
            {location.state.successMessage}
          </p>
        )}
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              User Management
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Create users and manage their details and assignments.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/users/deleted"
              className="rounded-xl border border-sky-200 bg-white px-4 py-2.5 text-sm font-semibold text-sky-900 transition hover:bg-sky-50"
            >
              Deleted Users
            </Link>
            <button
              type="button"
              onClick={() => setShowForm(!showForm)}
              className="rounded-xl bg-sky-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-800"
            >
              {showForm ? "Cancel" : "Add User"}
            </button>
          </div>
        </div>

        {showForm && (
          <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="mb-5 text-lg font-bold text-slate-800">
              Create New User
            </h2>

            <form onSubmit={handleCreateUser} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-600">
                    Name
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 p-3 text-sm outline-none transition focus:border-sky-700 focus:ring-2 focus:ring-sky-100"
                    placeholder="Enter full name"
                    required
                  />
                  <p className="mt-1 text-xs text-slsate-500">
                    Name must be at least 3 characters long.
                  </p>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-600">
                    Email
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 p-3 text-sm outline-none transition focus:border-sky-700 focus:ring-2 focus:ring-sky-100"
                    placeholder="Enter email"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-600">
                    Password
                  </label>
                  <input
                    type="password"
                    value={formData.password}
                    onChange={(e) =>
                      setFormData({ ...formData, password: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 p-3 text-sm outline-none transition focus:border-sky-700 focus:ring-2 focus:ring-sky-100"
                    placeholder="Enter password"
                    required
                  />
                  <div className="mt-2 space-y-1 texs-xs text-slate-500">
                    <p> Password must contain:  </p>
                    <p>- At least 8 characters  </p>
                    <p>- One uppercase and one lowercase letter </p>
                    <p>- One number </p>
                    <p>- One special character (@,#,$,etc.) </p>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-600">
                    Role
                  </label>
                  <select
                    value={formData.role}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        role: e.target.value,
                        managerIds: [],
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm outline-none transition focus:border-sky-700 focus:ring-2 focus:ring-sky-100"
                  >
                    <option value="MANAGER">Manager</option>
                    <option value="EMPLOYEE">Employee</option>
                  </select>
                </div>
              </div>

              {formData.role === "EMPLOYEE" && (
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-600">
                    Assign Managers
                  </label>

                  <div className="max-h-48 space-y-1 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-3">
                    {managers.map((manager) => (
                      <label
                        key={manager.id}
                        className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 text-sm text-slate-700 transition hover:bg-white"
                      >
                        <input
                          type="checkbox"
                          checked={formData.managerIds.includes(manager.id)}
                          onChange={(e) => {
                            const managerIds = e.target.checked
                              ? [...formData.managerIds, manager.id]
                              : formData.managerIds.filter(
                                  (id) => id !== manager.id,
                                );

                            setFormData({ ...formData, managerIds });
                          }}
                          className="h-4 w-4 accent-sky-800"
                        />
                        {manager.name}
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="rounded-xl bg-sky-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-800"
              >
                Create User
              </button>
            </form>
          </section>
        )}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
            <div>
              <h2 className="text-lg font-bold text-slate-800">All users</h2>
              <p className="mt-1 text-sm text-slate-500">
                {users.length} {users.length === 1 ? "user" : "users"}
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" className="px-5 py-3.5 sm:px-6">
                    Name
                  </th>
                  <th scope="col" className="px-5 py-3.5 sm:px-6">
                    Email
                  </th>
                  <th scope="col" className="px-5 py-3.5 sm:px-6">
                    Role
                  </th>
                  <th scope="col" className="px-5 py-3.5 sm:px-6">
                    Login Status
                  </th>
                  <th scope="col" className="px-5 py-3.5 text-right sm:px-6">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {users.length ? (
                  users.map((user) => (
                    <tr
                      key={user.id}
                      className="transition hover:bg-slate-50/80"
                    >
                      <td className="px-5 py-4 font-medium text-slate-800 sm:px-6">
                        {user.name}
                      </td>
                      <td className="px-5 py-4 text-slate-600 sm:px-6">
                        {user.email}
                      </td>
                      <td className="px-5 py-4 sm:px-6">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                            user.role === "MANAGER"
                              ? "bg-sky-50 text-sky-900"
                              : user.role === "EMPLOYEE"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-violet-50 text-violet-700"
                          }`}
                        >
                          {user.role}
                        </span>
                      </td>
                      <td className="px-5 py-4 sm:px-6">
                        {(() => {
                          const role = String(user.role).trim().toUpperCase();
                          const loginStatus =
                            role === "EMPLOYEE"
                              ? String(user.loginStatus).trim().toUpperCase()
                              : "ACTIVE";

                          return (
                            <span
                              className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                                loginStatus === "LOCKED"
                                  ? "bg-red-100 text-red-800"
                                  : "bg-emerald-100 text-emerald-800"
                              }`}
                            >
                              {loginStatus === "LOCKED" ? "Locked" : "Active"}
                            </span>
                          );
                        })()}
                      </td>
                      <td className="px-5 py-4 text-right sm:px-6">
                        <button
                          type="button"
                          onClick={() => navigate(`/users/${user.id}`)}
                          className="rounded-lg border border-sky-200 px-3.5 py-2 text-sm font-semibold text-sky-900 transition hover:bg-sky-50"
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-6 py-12 text-center text-sm text-slate-500"
                    >
                      No users found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
      {/* <Link to="/dashboard" className="text-sm text-sky-700 hover:underline">
        Back to Dashboard
      </Link> */}
    </main>
    </div>
  );
};

export default AdminUserManagementPage;
