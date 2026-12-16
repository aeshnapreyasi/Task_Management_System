import { useState } from "react";
import {
  formatDateInputValue,
  getTodayDateInputValue,
  isPastDateInputValue,
} from "./taskDateUtils";

function UpdateTask({ task, onClose, onSubmit, saving, employees = [] }) {
  const [dueDateError, setDueDateError] = useState("");
  const minimumDueDate = getTodayDateInputValue();

  const handleSubmit = (event) => {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const dueDate = formData.get("dueDate") || "";

    if (isPastDateInputValue(dueDate, minimumDueDate)) {
      setDueDateError("Due date must be today or later.");
      return;
    }

    setDueDateError("");

    const taskData = {
      title: formData.get("title").trim(),
      description: formData.get("description").trim(),
      priority: formData.get("priority"),
      dueDate: dueDate || null,
      employeeId: formData.get("employeeId"),
    };

    onSubmit(task.id, taskData);
  };

  const formattedDueDate = formatDateInputValue(task.dueDate);

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-5 max-h-[55vh] space-y-4 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-5"
    >
      <h3 className="text-lg font-semibold text-slate-900">Update Task</h3>

      <div>
        <label className="mb-2 block text-sm text-slate-700">Task title</label>
        <input
          type="text"
          name="title"
          defaultValue={task.title}
          maxLength={200}
          required
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-900 outline-none focus:border-sky-800"
        />
      </div>

      <div>
        <label className="mb-2 block text-sm text-slate-700">Description</label>
        <textarea
          name="description"
          defaultValue={task.description || ""}
          rows={3}
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-900 outline-none focus:border-sky-800"
        />
      </div>

      <div>
        <label className="mb-2 block text-sm text-slate-700">
          Assign Task To
        </label>
        <select
          name="employeeId"
          defaultValue={task.userId || ""}
          required
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-900 outline-none focus:border-sky-800"
        >
          <option value="" disabled>
            Select an employee
          </option>

          {employees.map((employee) => (
            <option key={employee.id} value={employee.id}>
              {employee.name} ({employee.email})
            </option>
          ))}
        </select>

        {employees.length === 0 && (
          <p className="mt-2 text-sm text-amber-700">
            No employees are assigned to this project yet.
          </p>
        )}
      </div>

      <div>
        <label className="mb-2 block text-sm text-slate-700">Priority</label>
        <select
          name="priority"
          defaultValue={task.priority}
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-900 outline-none focus:border-sky-800"
        >
          <option value="LOW">Low</option>
          <option value="MEDIUM">Medium</option>
          <option value="HIGH">High</option>
        </select>
      </div>

      <div>
        <label className="mb-2 block text-sm text-slate-700">Due Date</label>
        <input
          type="date"
          name="dueDate"
          defaultValue={formattedDueDate}
          min={minimumDueDate}
          onChange={(event) =>
            setDueDateError(
              isPastDateInputValue(event.target.value, minimumDueDate)
                ? "Due date must be today or later."
                : "",
            )
          }
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-900 outline-none focus:border-sky-800"
        />
        {dueDateError && (
          <p role="alert" className="mt-1 text-sm text-red-700">
            {dueDateError}
          </p>
        )}
      </div>

      <div className="flex justify-end gap-3">
        <button
          type="button"
          onClick={onClose}
          disabled={saving}
          className="rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-700 hover:bg-white disabled:opacity-50"
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={saving || employees.length === 0}
          className="rounded-lg bg-sky-900 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </div>
    </form>
  );
}


export default UpdateTask;