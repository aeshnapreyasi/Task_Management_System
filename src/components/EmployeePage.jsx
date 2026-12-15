import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { clearUser } from "../redux/authSlice";
import Sidebar from "./Sidebar";
import useSidebarCollapsed from "./useSidebarCollapsed";

export default function EmployeePage() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const user = useSelector((state) => state.auth.user);
  const { collapsed: sidebarCollapsed, toggleSidebar } = useSidebarCollapsed();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const response = await fetch("/api/projects/employees", {
          credentials: "include",
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Failed to fetch employees");
        }

        setEmployees(result.employees || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchEmployees();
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

  return (
    <div className="min-h-screen bg-slate-100">
      <>
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggle={toggleSidebar}
          onLogout={handleLogout}
          role={user?.role}
          showEmployees
        />
        <main
          className={`min-h-screen px-6 py-8 transition-[margin-left] duration-300 ease-in-out md:px-10 ${
            sidebarCollapsed ? "md:ml-20" : "md:ml-72"
          }`}
        >
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-slate-800">Employees</h1>
            <p className="mt-1 text-sm text-slate-500">
              Manage employees assigned to you.
            </p>
          </div>

          {loading ? (
            <p className="text-slate-500">Loading employees...</p>
          ) : error ? (
            <p className="text-red-600">{error}</p>
          ) : employees.length === 0 ? (
            <p className="rounded-xl bg-white p-6 text-slate-500 shadow-sm">
              No employees assigned to you yet.
            </p>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {employees.map((employee) => (
                <div
                  key={employee.id}
                  className="rounded-xl bg-white p-5 shadow-sm"
                >
                  <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-sky-100 font-semibold text-sky-700">
                    {employee.name?.charAt(0).toUpperCase()}
                  </div>

                  <h2 className="font-semibold text-slate-800">
                    {employee.name}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    {employee.email}
                  </p>
                </div>
              ))}
            </div>
          )}
        </main>
      </>
    </div>
  );
}
