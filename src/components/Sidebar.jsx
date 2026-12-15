import { Link, NavLink } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  ListChecks,
  LogOut,
  SquareKanban,
  Users,
} from "lucide-react";
import BrandMark from "./BrandMark";
import LogoutButton from "./LogoutButton";

const primaryLinks = [
  { to: "/dashboard", label: "Dashboard", Icon: LayoutDashboard },
  { to: "/projects", label: "Projects", Icon: SquareKanban },
  { to: "/tasks", label: "Tasks", Icon: ListChecks },
];

export default function Sidebar({
  collapsed,
  onToggle,
  onLogout,
  role,
  showEmployees = false,
}) {
  const links = [
    ...primaryLinks,
    ...(role === "MANAGER" || showEmployees
      ? [{ to: "/employees", label: "Employees", Icon: Users }]
      : []),
    ...(role === "ADMIN"
      ? [{ to: "/users", label: "Users", Icon: Users }]
      : []),
  ];

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-20 hidden flex-col overflow-x-hidden bg-[#080b0f] py-6 text-white transition-[width,padding] duration-300 ease-in-out md:flex ${
        collapsed ? "w-20 px-2" : "w-72 px-4"
      }`}
    >
      <div className="relative mb-8 flex min-h-9 w-full items-center overflow-hidden">
        <Link
          to="/dashboard"
          aria-hidden={collapsed}
          tabIndex={collapsed ? -1 : undefined}
          className={`flex h-9 min-w-0 items-center gap-2.5 overflow-hidden whitespace-nowrap transition-[max-width,opacity,transform] duration-300 ease-in-out ${
            collapsed
              ? "pointer-events-none max-w-0 -translate-x-2 opacity-0"
              : "max-w-[210px] translate-x-0 opacity-100"
          }`}
        >
          <BrandMark />
          <span className="text-xs font-semibold tracking-[0.1em]">
            ᴛᴀꜱᴋ ᴍᴀɴᴀɢᴇᴍᴇɴᴛ ꜱʏꜱᴛᴇᴍ
          </span>
        </Link>
        <button
          type="button"
          onClick={onToggle}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="absolute top-0 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-300 transition-[left,color,background-color] duration-300 ease-in-out hover:bg-white/10 hover:text-white"
          style={{
            left: collapsed ? "calc(50% - 18px)" : "calc(100% - 36px)",
          }}
        >
          {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </button>
      </div>

      <p
        aria-hidden={collapsed}
        className={`overflow-hidden whitespace-nowrap px-3 text-xs font-semibold uppercase tracking-[0.16em] text-slate-500 transition-[max-height,margin,opacity] duration-300 ease-in-out ${
          collapsed ? "mb-0 max-h-0 opacity-0" : "mb-3 max-h-6 opacity-100"
        }`}
      >
        Workspace
      </p>
      <nav className="space-y-1">
        {links.map(({ to, label, Icon }) => (
          <NavLink
            key={to}
            to={to}
            aria-label={label}
            title={collapsed ? label : undefined}
            className={({ isActive }) =>
              `relative flex h-11 w-full items-center overflow-hidden rounded-xl px-3 text-sm font-medium transition-colors duration-200 ${
                isActive
                  ? "bg-sky-900 text-white"
                  : "text-slate-300 hover:bg-white/10"
              }`
            }
          >
            <span
              aria-hidden="true"
              className="absolute transition-[left] duration-300 ease-in-out"
              style={{ left: collapsed ? "calc(50% - 9px)" : "12px" }}
            >
              <Icon size={18} />
            </span>
            <span
              aria-hidden={collapsed}
              className={`block overflow-hidden whitespace-nowrap transition-[max-width,margin-left,opacity,transform] duration-300 ease-in-out ${
                collapsed
                  ? "ml-0 max-w-0 -translate-x-1 opacity-0"
                  : "ml-[30px] max-w-[180px] translate-x-0 opacity-100"
              }`}
            >
              {label}
            </span>
          </NavLink>
        ))}
      </nav>

      <LogoutButton
        onLogout={onLogout}
        aria-label="Log out"
        title={collapsed ? "Log out" : undefined}
        className="relative mt-auto flex h-11 w-full items-center overflow-hidden rounded-xl px-3 text-sm font-medium text-slate-300 transition-colors duration-200 hover:bg-white/10 hover:text-white"
      >
        <span
          aria-hidden="true"
          className="absolute transition-[left] duration-300 ease-in-out"
          style={{ left: collapsed ? "calc(50% - 9px)" : "12px" }}
        >
          <LogOut size={18} />
        </span>
        <span
          aria-hidden={collapsed}
          className={`block overflow-hidden whitespace-nowrap transition-[max-width,margin-left,opacity,transform] duration-300 ease-in-out ${
            collapsed
              ? "ml-0 max-w-0 -translate-x-1 opacity-0"
              : "ml-[30px] max-w-[180px] translate-x-0 opacity-100"
          }`}
        >
          Log out
        </span>
      </LogoutButton>
    </aside>
  );
}
