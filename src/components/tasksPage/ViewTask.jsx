function ViewTask({
  tasks,
  tasksLoading,
  tasksError,
  isManager,
  onStatusChange,
  onEditTask,
  onDeleteTask,
}) {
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
          <h3 className="font-semibold text-slate-900">{task.title}</h3>

          {task.description && (
            <p className="mt-1 text-sm text-slate-600">{task.description}</p>
          )}

          {/* NEW: Show the employee assigned to this task. */}
          {isManager && (
            <p className="mt-2 text-sm text-sky-900">
              Assigned to: {task.user?.name || "Employee name unavailable"}
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
            {isManager ? (
              <span className="text-sky-900">Status: {task.status}</span>
            ) : (
              <label className="flex items-center gap-2 text-sky-900">
                Status:
                <select
                  value={task.status}
                  onChange={(event) =>
                    onStatusChange(task.id, event.target.value)
                  }
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-900"
                >
                  <option value="TODO">To Do</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="COMPLETED">Completed</option>
                </select>
              </label>
            )}

            <span className="text-slate-500">Priority: {task.priority}</span>

            {task.dueDate && (
              <span className="text-slate-500">
                Due: {new Date(task.dueDate).toLocaleDateString()}
              </span>
            )}
          </div>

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

          {isManager && (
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
    </div>
  );
}

export default ViewTask;
