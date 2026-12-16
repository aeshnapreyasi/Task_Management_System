import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

export default function AdminDeletedProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [pendingAction, setPendingAction] = useState(null);

  const fetchDeletedProjects = useCallback(async () => {
    const response = await fetch("/api/projects/deleted", {
      credentials: "include",
    });
    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Failed to fetch deleted projects");
    }

    return result.projects;
  }, []);

  useEffect(() => {
    let isCurrent = true;

    fetchDeletedProjects()
      .then((loadedProjects) => {
        if (isCurrent) {
          setProjects(loadedProjects);
          setLoadError("");
        }
      })
      .catch((error) => {
        if (isCurrent) {
          setLoadError(error.message || "Failed to fetch deleted projects");
        }
      })
      .finally(() => {
        if (isCurrent) {
          setLoading(false);
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [fetchDeletedProjects]);

  const refreshDeletedProjects = async () => {
    setLoading(true);
    setLoadError("");

    try {
      setProjects(await fetchDeletedProjects());
    } catch (error) {
      setLoadError(error.message || "Failed to fetch deleted projects");
    } finally {
      setLoading(false);
    }
  };

  const handleRestore = async (project) => {
    if (pendingAction) return;

    setPendingAction({ projectId: project.id, type: "restore" });
    setActionError("");
    setSuccessMessage("");

    try {
      const response = await fetch(
        `/api/projects/restore/${project.id}`,
        {
          method: "PATCH",
          credentials: "include",
        },
      );
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to restore project");
      }

      setSuccessMessage(result.message || `${project.name} was restored.`);
      await refreshDeletedProjects();
    } catch (error) {
      setActionError(error.message || "Failed to restore project");
    } finally {
      setPendingAction(null);
    }
  };

  const handlePermanentDelete = async (project) => {
    if (pendingAction) return;

    const confirmed = window.confirm(
      `Permanently delete "${project.name}" and its tasks? This cannot be undone.`,
    );

    if (!confirmed) return;

    setPendingAction({ projectId: project.id, type: "delete" });
    setActionError("");
    setSuccessMessage("");

    try {
      const response = await fetch(
        `/api/projects/hard-delete/${project.id}`,
        {
          method: "DELETE",
          credentials: "include",
        },
      );
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to permanently delete project");
      }

      setSuccessMessage(
        result.message || `${project.name} was permanently deleted.`,
      );
      await refreshDeletedProjects();
    } catch (error) {
      setActionError(error.message || "Failed to permanently delete project");
    } finally {
      setPendingAction(null);
    }
  };

  return (
    <main className="min-h-screen bg-[#f5f7fb] p-5 text-slate-900 sm:p-6 md:p-10">
      <div className="mx-auto max-w-[1500px]">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              Deleted Projects
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Restore projects or permanently delete them and their tasks.
            </p>
          </div>
          <Link
            to="/projects"
            className="rounded-xl border border-sky-200 bg-white px-4 py-2.5 text-sm font-semibold text-sky-900 transition hover:bg-sky-50"
          >
            Back to Projects
          </Link>
        </div>

        {successMessage && (
          <p
            role="status"
            className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
          >
            {successMessage}
          </p>
        )}

        {actionError && (
          <p
            role="alert"
            className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {actionError}
          </p>
        )}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
            <div>
              <h2 className="text-lg font-bold text-slate-800">
                Soft-deleted projects
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {projects.length}{" "}
                {projects.length === 1 ? "project" : "projects"}
              </p>
            </div>
            <button
              type="button"
              onClick={refreshDeletedProjects}
              disabled={loading || Boolean(pendingAction)}
              className="rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Loading..." : "Refresh"}
            </button>
          </div>

          {loadError ? (
            <div className="p-5 sm:p-6">
              <p
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
              >
                {loadError}
              </p>
              <button
                type="button"
                onClick={refreshDeletedProjects}
                disabled={loading}
                className="mt-4 rounded-lg bg-sky-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-800 disabled:opacity-50"
              >
                {loading ? "Loading..." : "Try again"}
              </button>
            </div>
          ) : loading ? (
            <p className="px-5 py-12 text-center text-sm text-slate-500 sm:px-6">
              Loading deleted projects...
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th scope="col" className="px-5 py-3.5 sm:px-6">
                      Project
                    </th>
                    <th scope="col" className="px-5 py-3.5 sm:px-6">
                      Manager
                    </th>
                    <th scope="col" className="px-5 py-3.5 sm:px-6">
                      Tasks
                    </th>
                    <th scope="col" className="px-5 py-3.5 sm:px-6">
                      Deleted
                    </th>
                    <th scope="col" className="px-5 py-3.5 text-right sm:px-6">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {projects.length ? (
                    projects.map((project) => (
                      <tr
                        key={project.id}
                        className="transition hover:bg-slate-50/80"
                      >
                        <td className="px-5 py-4 font-medium text-slate-800 sm:px-6">
                          {project.name}
                        </td>
                        <td className="px-5 py-4 text-slate-600 sm:px-6">
                          {project.manager?.name || "—"}
                        </td>
                        <td className="px-5 py-4 text-slate-600 sm:px-6">
                          {project._count?.tasks ?? 0}
                        </td>
                        <td className="px-5 py-4 text-slate-600 sm:px-6">
                          {project.deletedAt
                            ? new Date(project.deletedAt).toLocaleDateString()
                            : "—"}
                        </td>
                        <td className="px-5 py-4 text-right sm:px-6">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => handleRestore(project)}
                              disabled={Boolean(pendingAction)}
                              className="rounded-lg border border-sky-200 px-3 py-2 text-sm font-semibold text-sky-900 transition hover:bg-sky-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {pendingAction?.projectId === project.id &&
                              pendingAction.type === "restore"
                                ? "Restoring..."
                                : "Restore"}
                            </button>
                            <button
                              type="button"
                              onClick={() => handlePermanentDelete(project)}
                              disabled={Boolean(pendingAction)}
                              className="rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {pendingAction?.projectId === project.id &&
                              pendingAction.type === "delete"
                                ? "Deleting..."
                                : "Permanently Delete"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-6 py-12 text-center text-sm text-slate-500"
                      >
                        No deleted projects found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
