import { useState } from "react";

function formatUpdateDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function TaskRemarks({ task, onStatusUpdated }) {
  const [remark, setRemark] = useState("");
  const [holdReason, setHoldReason] = useState("");
  const [remarkOpen, setRemarkOpen] = useState(false);
  const [holdModalOpen, setHoldModalOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [updates, setUpdates] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function loadHistory() {
    setHistoryLoading(true);
    setError("");

    try {
      const response = await fetch(`/api/tasks/${task.id}/updates`, {
        credentials: "include",
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to load task update history.");
      }

      setUpdates(
        Array.isArray(result)
          ? result
          : result.updates || result.taskUpdates || [],
      );
    } catch (requestError) {
      setError(
        requestError.message || "Unable to load task update history.",
      );
    } finally {
      setHistoryLoading(false);
    }
  }

  async function toggleHistory() {
    const nextOpen = !historyOpen;
    setHistoryOpen(nextOpen);
    if (nextOpen) {
      await loadHistory();
    }
  }

  async function submitRemark(event) {
    event.preventDefault();

    if (!remark.trim()) return;

    setSubmitting(true);
    setError("");

    try {
      const response = await fetch(`/api/tasks/${task.id}/remarks`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ remark: remark.trim() }),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to add the remark.");
      }

      setRemark("");
      setRemarkOpen(false);
      if (historyOpen) await loadHistory();
    } catch (requestError) {
      setError(requestError.message || "Unable to add the remark.");
    } finally {
      setSubmitting(false);
    }
  }

  async function submitHold(event) {
    event.preventDefault();

    if (!holdReason.trim()) return;

    setSubmitting(true);
    setError("");

    try {
      const response = await fetch(`/api/tasks/${task.id}/hold`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: holdReason.trim() }),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to put the task on hold.");
      }

      setHoldReason("");
      setHoldModalOpen(false);
      onStatusUpdated?.(task.id, "ON_HOLD");
      if (historyOpen) await loadHistory();
    } catch (requestError) {
      setError(requestError.message || "Unable to put the task on hold.");
    } finally {
      setSubmitting(false);
    }
  }

  async function resumeHeldTask() {
    setSubmitting(true);
    setError("");

    try {
      const response = await fetch(`/api/tasks/${task.id}/status`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "IN_PROGRESS" }),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to resume task.");
      }

      onStatusUpdated?.(task.id, "IN_PROGRESS");
    } catch (requestError) {
      setError(requestError.message || "Unable to resume task.");
    } finally {
      setSubmitting(false);
    }
  }

  const holdDisabled = task.status === "COMPLETED";

  function closeHoldModal() {
    if (submitting) return;
    setHoldModalOpen(false);
    setHoldReason("");
  }

  return (
    <div className="mt-4 border-t border-slate-200 pt-4">
      {error && (
        <p role="alert" className="mb-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {!remarkOpen ? (
            <button
              type="button"
              onClick={() => setRemarkOpen(true)}
              className="rounded-lg border border-sky-200 bg-white px-3 py-2 text-sm font-semibold text-sky-900 hover:bg-sky-50"
            >
              Add Daily Update
            </button>
          ) : (
            <form onSubmit={submitRemark} className="flex flex-col gap-2 sm:flex-row">
              <input
                value={remark}
                onChange={(event) => setRemark(event.target.value)}
                placeholder="Add a general remark"
                className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-700"
              />
              <button
                type="submit"
                disabled={submitting || !remark.trim()}
                className="rounded-lg bg-sky-800 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
              >
                Submit Remark
              </button>
            </form>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2 text-sm font-semibold text-slate-700">
          <span>Hold</span>
          <button
            type="button"
            role="switch"
            aria-checked={task.status === "ON_HOLD"}
            aria-label="Hold task"
            onClick={() => {
              if (submitting || task.status === "COMPLETED") return;
              if (task.status === "ON_HOLD") {
                resumeHeldTask();
              } else {
                setHoldModalOpen(true);
              }
            }}
            disabled={task.status === "COMPLETED" || submitting}
            className={`relative h-6 w-11 rounded-full border transition ${
              task.status === "ON_HOLD"
                ? "border-amber-500 bg-amber-500"
                : "border-slate-300 bg-slate-300"
            } disabled:cursor-not-allowed disabled:opacity-50`}
          >
            <span
              className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition ${
                task.status === "ON_HOLD" ? "left-6" : "left-0.5"
              }`}
            />
          </button>
        </div>
      </div>

      {holdModalOpen && !holdDisabled && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeHoldModal();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby={`hold-title-${task.id}`}
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl"
          >
            <h2 id={`hold-title-${task.id}`} className="text-lg font-bold text-slate-900">
              Put Task On Hold
            </h2>
            <form onSubmit={submitHold} className="mt-4">
              <label className="text-sm font-semibold text-slate-700" htmlFor={`hold-reason-${task.id}`}>
                Hold Reason
              </label>
              <textarea
                id={`hold-reason-${task.id}`}
                value={holdReason}
                onChange={(event) => setHoldReason(event.target.value)}
                rows={4}
                className="mt-2 w-full resize-y rounded-lg border border-amber-300 px-3 py-2 text-sm outline-none focus:border-amber-600"
              />
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={closeHoldModal}
                  disabled={submitting}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || !holdReason.trim()}
                  className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                >
                  Confirm Hold
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      <button
        type="button"
        onClick={toggleHistory}
        className="mt-2 block text-sm font-semibold text-sky-900 hover:underline"
      >
        {historyOpen ? "Hide Update History" : "View Update History"}
      </button>

      {historyOpen && (
        <div className="mt-3 max-h-64 overflow-y-auto space-y-2 pr-1">
          {historyLoading ? (
            <p className="text-sm text-slate-500">Loading history...</p>
          ) : updates.length === 0 ? (
            <p className="text-sm text-slate-500">No updates found.</p>
          ) : (
            updates.map((update) => {
              const hold = update.type === "ON_HOLD";
              const creator = update.createdBy || update.creator;

              return (
                <div
                  key={update.id}
                  className={`rounded-lg border px-3 py-2 text-sm ${
                    hold
                      ? "border-amber-200 bg-amber-50"
                      : "border-blue-200 bg-blue-50"
                  }`}
                >
                  <p className={`font-semibold ${hold ? "text-amber-800" : "text-blue-800"}`}>
                    {hold ? "Hold Reason" : "General Remark"}
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-slate-700">
                    {update.remark}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Created by {creator?.name || "Unknown"} ·{" "}
                    {formatUpdateDate(update.createdAt)}
                  </p>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

export default TaskRemarks;
