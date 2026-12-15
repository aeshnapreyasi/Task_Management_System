import { useEffect, useId, useRef, useState } from "react";

export default function LogoutButton({
  onLogout,
  children,
  className,
  ...buttonProps
}) {
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const titleId = useId();
  const triggerRef = useRef(null);
  const cancelRef = useRef(null);

  useEffect(() => {
    if (!isConfirmOpen) {
      return undefined;
    }

    const trigger = triggerRef.current;
    cancelRef.current?.focus();
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsConfirmOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      trigger?.focus();
    };
  }, [isConfirmOpen]);

  function confirmLogout() {
    setIsConfirmOpen(false);
    onLogout();
  }

  return (
    <>
      <button
        {...buttonProps}
        ref={triggerRef}
        type="button"
        className={className}
        onClick={() => setIsConfirmOpen(true)}
      >
        {children}
      </button>
      {isConfirmOpen && (
        <div
          className="fixed inset-0 z-[100] flex cursor-pointer items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setIsConfirmOpen(false);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="w-full max-w-md cursor-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-7"
          >
            <h2
              id={titleId}
              className="text-lg font-semibold text-slate-900"
            >
              Confirm logout
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Are you sure you want to log out?
            </p>
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                ref={cancelRef}
                type="button"
                onClick={() => setIsConfirmOpen(false)}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 sm:w-auto"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmLogout}
                className="w-full rounded-xl bg-sky-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-800 sm:w-auto"
              >
                Yes, Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
