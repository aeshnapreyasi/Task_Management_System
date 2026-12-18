import { useState } from "react";
import {
  taskPriorityColors,
  taskStatusColors,
} from "./taskDisplayStyles";
import TaskRemarks from "./TaskRemarks";

const taskStatusLabels = {
  TODO: "To do",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
  ON_HOLD: "On hold",
};

function formatCompletionDate(value) {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function ViewTask({
  tasks,
  tasksLoading,
  tasksError,
  isManager,
  canDeleteTasks,
  onStatusChange,
  onEditTask,
  onDeleteTask,
  onTaskStatusUpdated,
}) {
  const [detailsTask, setDetailsTask] = useState(null);

  if (tasksLoading) {
    return <p className="py-6 text-center text-slate-500">Loading tasks...</p>;
  }

  if (tasksError) {
    return <p className="py-6 text-center text-red-700">{tasksError}</p>;
  }

  if (!tasks || tasks.length === 0) {
    return (
      <p className="py-8 text-center text-slate-500">No tasks found here!</p>
    );
  }

  return (
    <div className="h-full flex-1 overflow-y-auto py-6">
      {tasks.map((task) => (
        <div
          key={task.id}
          className="mb-4 rounded-xl border border-slate-200 bg-slate-50 p-4"
        >
          <div>
            <h3 className="break-words font-semibold leading-6 text-slate-900">
              {task.title}
            </h3>
          </div>

          <div className="mt-2 space-y-1 text-sm text-slate-600">
            <p>
              Current assignment:{" "}
              <span className="font-medium text-sky-900">
                {task.user?.name || "Unassigned"}
              </span>
            </p>
            {task.status === "COMPLETED" && (
              <>
                <p>
                  Completed by:{" "}
                  {task.completedByName ||
                    task.completedBy?.name ||
                    task.completedByUser?.name ||
                    "—"}
                </p>
                <p>
                  Completion date: {formatCompletionDate(task.completedAt)}
                </p>
              </>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm">
            <div className="flex flex-wrap items-center gap-3">
              {isManager ? (
                <span
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                    taskStatusColors[task.status] ||
                    "bg-slate-100 text-slate-600"
                  }`}
                >
                  Status: {taskStatusLabels[task.status] || task.status}
                </span>
              ) : (
                <label className="flex items-center gap-2">
                  Status:
                  <select
                    value={task.status}
                    onChange={(event) =>
                      onStatusChange(task.id, event.target.value)
                    }
                    className={`rounded-lg border border-slate-200 px-3 py-2 ${
                      taskStatusColors[task.status] ||
                      "bg-white text-slate-900"
                    }`}
                  >
                    {task.status === "ON_HOLD" && (
                      <option value="ON_HOLD" disabled>
                        On hold
                      </option>
                    )}
                    <option value="TODO">To Do</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="COMPLETED">Completed</option>
                  </select>
                </label>
              )}

              <span
                className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                  taskPriorityColors[task.priority] ||
                  "bg-slate-100 text-slate-600"
                }`}
              >
                Priority: {task.priority}
              </span>

              {task.dueDate && (
                <span className="text-slate-500">
                  Due: {new Date(task.dueDate).toLocaleDateString()}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setDetailsTask(task)}
              aria-label={`View details for ${task.title}`}
              className="shrink-0 rounded-lg border border-sky-200 bg-white px-3 py-1.5 text-xs font-semibold text-sky-900 transition hover:bg-sky-50"
            >
              Details
            </button>
          </div>

          <TaskRemarks
            task={task}
            onStatusUpdated={onTaskStatusUpdated}
          />

          {isManager && (
            <div className="mt-4 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => onEditTask(task)}
                className="rounded-lg bg-sky-900 px-4 py-2 text-sm text-white hover:bg-sky-800"
              >
                Edit
              </button>
            </div>
          )}

          {canDeleteTasks && (
            <div className="mt-4 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => onDeleteTask(task)}
                className="rounded-lg bg-red-700 px-4 py-2 text-sm text-white hover:bg-red-800"
              >
                Delete
              </button>
            </div>
          )}
        </div>
      ))}

      {detailsTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby={`task-details-title-${detailsTask.id}`}
            className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h2
                  id={`task-details-title-${detailsTask.id}`}
                  className="text-lg font-bold text-slate-900"
                >
                  Task details
                </h2>
                <p className="mt-1 break-words text-sm font-medium text-slate-600">
                  {detailsTask.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailsTask(null)}
                aria-label="Close task details"
                className="shrink-0 rounded-lg px-2 py-1 text-xl leading-none text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                ×
              </button>
            </div>
            <p className="mt-5 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">
              {detailsTask.description?.trim() ||
                "No description available"}
            </p>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setDetailsTask(null)}
                className="rounded-lg bg-sky-900 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800"
              >
                Close
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default ViewTask;
