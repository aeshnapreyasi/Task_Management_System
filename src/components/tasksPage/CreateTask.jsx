import { useState } from "react";
import {
  getTodayDateInputValue,
  isPastDateInputValue,
} from "./taskDateUtils";

function CreateTask({ onClose, onSubmit, saving, employees = [] }) {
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

    // NEW: Include the selected employee's ID in task data.
    const taskData = {
      title: formData.get("title").trim(),
      description: formData.get("description").trim(),
      priority: formData.get("priority"),
      dueDate: dueDate || null,
      employeeId: formData.get("employeeId"),
    };

    onSubmit(taskData);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-5 flex min-h-0 flex-1 flex-col space-y-4 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-4 sm:p-5"
    >
      <h3 className="text-lg font-semibold text-slate-900">
        Create New Task
      </h3>

      <div>
        <label className="mb-2 block text-sm text-slate-700">Task title</label>
        <input
          type="text"
          name="title"
          placeholder="Enter task title"
          maxLength={200}
          required
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-900 outline-none focus:border-sky-800"
        />
      </div>

      <div>
        <label className="mb-2 block text-sm text-slate-700">Description</label>
        <textarea
          name="description"
          placeholder="Enter task description"
          rows={3}
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-900 outline-none focus:border-sky-800"
        />
      </div>

      {/* NEW: Dropdown lists only employees assigned to this project. */}
      <div>
        <label className="mb-2 block text-sm text-slate-700">
          Assign Task To
        </label>
        <select
          name="employeeId"
          defaultValue=""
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
          defaultValue="MEDIUM"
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
          className="rounded-lg border border-slate-200 px-4 text-sm text-slate-700 hover:bg-white disabled:opacity-50"
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={saving || employees.length === 0}
          className="rounded-lg bg-sky-900 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-50"
        >
          {saving ? "Creating..." : "Create Task"}
        </button>
      </div>
    </form>
  );
}

export default CreateTask;
