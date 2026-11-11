function DeleteTask({ task, onClose, onConfirm, deleting }){
  return(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl">
        <h3 className="text-lg font-semibold text-slate-900">
          Delete Task
        </h3>

        <p className="mt-3 text-sm text-slate-600">
          Are you sure you want to delete {" "}
          <span className="font-semibold text-slate-900">
            "{task.title}"
          </span>
          ? This action cannot be undone.
        </p>

        <div className="mt-6 flex justify-end gap-3">
          <button 
            type="button"
            onClick={onClose}
            disabled={deleting}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={onConfirm}
              disabled={deleting}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-50"
            >
              {deleting ? "Deleting.....": "Delete Task"}
            </button>
        </div>
      </div>
    </div>
  );
}

export default DeleteTask;