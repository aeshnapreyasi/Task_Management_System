import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

export default function AdminDeletedUsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [confirmUser, setConfirmUser] = useState(null);
  const [confirmRestoreUser, setConfirmRestoreUser] = useState(null);
  const [pendingAction, setPendingAction] = useState(null);

  const fetchDeletedUsers = useCallback(async () => {
    const response = await fetch("/api/deleted", {
      credentials: "include",
    });
    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Failed to fetch deleted users");
    }

    return result.users;
  }, []);

  useEffect(() => {
    let isCurrent = true;

    fetchDeletedUsers()
      .then((loadedUsers) => {
        if (isCurrent) {
          setUsers(loadedUsers);
          setLoadError("");
        }
      })
      .catch((error) => {
        if (isCurrent) {
          setLoadError(error.message || "Failed to fetch deleted users");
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
  }, [fetchDeletedUsers]);

  const refreshDeletedUsers = async () => {
    setLoading(true);
    setLoadError("");
    try {
      setUsers(await fetchDeletedUsers());
    } catch (error) {
      setLoadError(error.message || "Failed to fetch deleted users");
    } finally {
      setLoading(false);
    }
  };

  const handleRestore = async () => {
    if (!confirmRestoreUser || pendingAction) {
      return;
    }

    const user = confirmRestoreUser;
    setPendingAction({ userId: user.id, type: "restore" });
    setActionError("");
    setSuccessMessage("");

    try {
      const response = await fetch(`/api/restore/${user.id}`, {
        method: "PATCH",
        credentials: "include",
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to restore user");
      }

      setConfirmRestoreUser(null);
      setSuccessMessage(result.message || `${user.name} was restored.`);
      await refreshDeletedUsers();
    } catch (error) {
      setActionError(error.message || "Failed to restore user");
    } finally {
      setPendingAction(null);
    }
  };

  const handlePermanentDelete = async () => {
    if (!confirmUser || pendingAction) {
      return;
    }

    const user = confirmUser;
    setPendingAction({ userId: user.id, type: "delete" });
    setActionError("");
    setSuccessMessage("");

    try {
      const response = await fetch(`/api/users/hard-delete/${user.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Failed to permanently delete user",
        );
      }

      setConfirmUser(null);
      setSuccessMessage(
        result.message || `${user.name} was permanently deleted.`,
      );
      await refreshDeletedUsers();
    } catch (error) {
      setActionError(
        error.message || "Failed to permanently delete user",
      );
    } finally {
      setPendingAction(null);
    }
  };

  const closeConfirmation = () => {
    if (pendingAction) {
      return;
    }
    setConfirmUser(null);
    setConfirmRestoreUser(null);
    setActionError("");
  };

  return (
    <main className="min-h-screen bg-[#f5f7fb] p-5 text-slate-900 sm:p-6 md:p-10">
      <div className="mx-auto max-w-[1500px]">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              Deleted Users
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Restore users or permanently delete accounts that no longer have
              associated projects.
            </p>
          </div>
          <Link
            to="/users"
            className="rounded-xl border border-sky-200 bg-white px-4 py-2.5 text-sm font-semibold text-sky-900 transition hover:bg-sky-50"
          >
            Back to User Management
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

        {actionError && !confirmUser && !confirmRestoreUser && (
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
                Soft-deleted accounts
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {users.length} {users.length === 1 ? "user" : "users"}
              </p>
            </div>
            <button
              type="button"
              onClick={refreshDeletedUsers}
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
                onClick={refreshDeletedUsers}
                disabled={loading}
                className="mt-4 rounded-lg bg-sky-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-800 disabled:opacity-50"
              >
                {loading ? "Loading..." : "Try again"}
              </button>
            </div>
          ) : loading ? (
            <p className="px-5 py-12 text-center text-sm text-slate-500 sm:px-6">
              Loading deleted users...
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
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
                      Deleted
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
                        <td className="px-5 py-4 text-slate-600 sm:px-6">
                          {user.role}
                        </td>
                        <td className="px-5 py-4 text-slate-600 sm:px-6">
                          {user.deletedAt
                            ? new Date(user.deletedAt).toLocaleDateString()
                            : "-"}
                        </td>
                        <td className="px-5 py-4 text-right sm:px-6">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setActionError("");
                                setConfirmRestoreUser(user);
                              }}
                              disabled={Boolean(pendingAction)}
                              className="rounded-lg border border-sky-200 px-3 py-2 text-sm font-semibold text-sky-900 transition hover:bg-sky-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {pendingAction?.userId === user.id &&
                              pendingAction.type === "restore"
                                ? "Restoring..."
                                : "Restore"}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setActionError("");
                                setConfirmUser(user);
                              }}
                              disabled={Boolean(pendingAction)}
                              className="rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              Permanently Delete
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
                        No deleted users found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="mt-6 flex gap-4">
          <Link
            to="/users"
            className="text-sm text-sky-700 hover:underline"
          >
            Back to User Management
          </Link>
          <Link
            to="/dashboard"
            className="text-sm text-sky-700 hover:underline"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>

      {confirmUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="permanent-delete-title"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
          >
            <h2
              id="permanent-delete-title"
              className="text-xl font-bold text-slate-800"
            >
              Permanently delete user?
            </h2>
            <p className="mt-3 text-sm text-slate-600">
              This permanently deletes the account and cannot be undone.
            </p>
            <p className="mt-2 font-semibold text-slate-800">
              {confirmUser.name} ({confirmUser.email})
            </p>

            {actionError && (
              <p
                role="alert"
                className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
              >
                {actionError}
              </p>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={closeConfirmation}
                disabled={Boolean(pendingAction)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handlePermanentDelete}
                disabled={Boolean(pendingAction)}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {pendingAction?.type === "delete"
                  ? "Deleting..."
                  : "Delete Permanently"}
              </button>
            </div>
          </section>
        </div>
      )}

      {confirmRestoreUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="restore-user-title"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
          >
            <h2
              id="restore-user-title"
              className="text-xl font-bold text-slate-800"
            >
              Restore user?
            </h2>
            <p className="mt-3 text-sm text-slate-600">
              This restores login access for {confirmRestoreUser.name}. Previous
              project assignments and task assignments will not be restored;
              you can create new assignments after restoration.
            </p>
            <p className="mt-2 font-semibold text-slate-800">
              {confirmRestoreUser.name} ({confirmRestoreUser.email})
            </p>

            {actionError && (
              <p
                role="alert"
                className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
              >
                {actionError}
              </p>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={closeConfirmation}
                disabled={Boolean(pendingAction)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleRestore}
                disabled={Boolean(pendingAction)}
                className="rounded-lg bg-sky-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {pendingAction?.type === "restore"
                  ? "Restoring..."
                  : "Restore User"}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
