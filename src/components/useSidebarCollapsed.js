import { useState } from "react";

const STORAGE_KEY = "task-management-sidebar-collapsed";

export default function useSidebarCollapsed() {
  const [collapsed, setCollapsed] = useState(
    () => window.sessionStorage.getItem(STORAGE_KEY) === "true",
  );

  function toggleSidebar() {
    const nextCollapsed = !collapsed;
    window.sessionStorage.setItem(STORAGE_KEY, String(nextCollapsed));
    setCollapsed(nextCollapsed);
  }

  return { collapsed, toggleSidebar };
}
