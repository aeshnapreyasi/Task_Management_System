import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Check, CheckSquare } from "lucide-react";

function RegisterForm() {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setError("");

    const form = event.currentTarget;
    const formData = new FormData(form);
    const email = formData.get("email");
    const name = formData.get("name");
    const password = formData.get("password");
    const confirmPassword = formData.get("confirm-password");
    const role = formData.get("role");
    const invitationCode = formData.get("invitationCode");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role, invitationCode }),
      });
      const result = await response.json();
      console.log(result);

      if (!response.ok) {
        throw new Error(
          result.error || result.message || "Unable to create account.",
        );
      }

      setMessage(result.message);
      form.reset();
      navigate("/login");
    } catch (submitError) {
      setError(submitError.message || "Unable to connect to the server.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="min-h-screen bg-[#f5f7fb] p-4 text-slate-900 sm:p-8">
      <div className="mx-auto grid min-h-[calc(100vh-2rem)] max-w-6xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl sm:min-h-[calc(100vh-4rem)] md:grid-cols-[0.85fr_1.15fr]">
        <div className="relative hidden flex-col justify-between overflow-hidden bg-[#080b0f] p-10 text-white md:flex lg:p-14">
          <div className="absolute -right-20 -top-20 h-80 w-80 rounded-full border border-sky-700/40" />
          <div className="absolute -bottom-28 -left-20 h-96 w-96 rounded-full border border-sky-700/30" />
          <Link to="/" className="relative z-10 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-sky-900">
              <Check size={23} strokeWidth={3} />
            </span>
            <span className="text-xl font-bold">Task Management System</span>
          </Link>

          <div className="relative z-10">
            <div className="mb-7 flex h-20 w-20 items-center justify-center rounded-3xl bg-sky-900/70 text-sky-100">
              <CheckSquare size={42} strokeWidth={1.5} />
            </div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-sky-300">
              Start with clarity
            </p>
            <h1 className="mt-4 max-w-md text-4xl font-bold leading-tight lg:text-5xl">
              Bring your projects and people together.
            </h1>
            <p className="mt-5 max-w-md leading-7 text-slate-300">
              Create a workspace to plan projects, assign tasks, and see
              progress as it happens.
            </p>
          </div>

          <p className="relative z-10 text-sm text-slate-400">
            A clearer way to move work forward.
          </p>
        </div>

        <div className="flex items-center justify-center px-6 py-10 sm:px-12 lg:px-16">
          <div className="w-full max-w-lg">
            <Link
              to="/"
              className="mb-8 inline-flex items-center gap-2 text-lg font-bold md:hidden"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-sky-900 text-white">
                <Check size={20} strokeWidth={3} />
              </span>
              Taskly
            </Link>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-sky-800">
              Get started
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight">
              Create your account
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Set up your profile to join your team workspace.
            </p>

            <form className="mt-7 space-y-4" onSubmit={handleSubmit}>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="name"
                    className="mb-2 block text-sm font-medium text-slate-700"
                  >
                    Your name
                  </label>
                  <input
                    type="text"
                    name="name"
                    id="name"
                    autoComplete="name"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition placeholder:text-slate-400 focus:border-sky-800 focus:bg-white focus:ring-4 focus:ring-sky-900/10"
                    placeholder="Your name"
                    required
                  />
                </div>
                <div>
                  <label
                    htmlFor="email"
                    className="mb-2 block text-sm font-medium text-slate-700"
                  >
                    Email address
                  </label>
                  <input
                    type="email"
                    name="email"
                    id="email"
                    autoComplete="email"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition placeholder:text-slate-400 focus:border-sky-800 focus:bg-white focus:ring-4 focus:ring-sky-900/10"
                    placeholder="name@company.com"
                    required
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="password"
                    className="mb-2 block text-sm font-medium text-slate-700"
                  >
                    Password
                  </label>
                  <input
                    type="password"
                    name="password"
                    id="password"
                    minLength={8}
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition placeholder:text-slate-400 focus:border-sky-800 focus:bg-white focus:ring-4 focus:ring-sky-900/10"
                    required
                  />
                </div>
                <div>
                  <label
                    htmlFor="confirm-password"
                    className="mb-2 block text-sm font-medium text-slate-700"
                  >
                    Confirm password
                  </label>
                  <input
                    type="password"
                    name="confirm-password"
                    id="confirm-password"
                    minLength={8}
                    autoComplete="new-password"
                    placeholder="Repeat your password"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition placeholder:text-slate-400 focus:border-sky-800 focus:bg-white focus:ring-4 focus:ring-sky-900/10"
                    required
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="role"
                    className="mb-2 block text-sm font-medium text-slate-700"
                  >
                    Register as
                  </label>
                  <select
                    name="role"
                    id="role"
                    required
                    defaultValue=""
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-700 outline-none transition focus:border-sky-800 focus:bg-white focus:ring-4 focus:ring-sky-900/10"
                  >
                    <option value="" disabled>
                      Select your role
                    </option>
                    <option value="MANAGER">Manager</option>
                    <option value="EMPLOYEE">Employee</option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="invitationCode"
                    className="mb-2 block text-sm font-medium text-slate-700"
                  >
                    Invitation code
                  </label>
                  <input
                    type="password"
                    name="invitationCode"
                    id="invitationCode"
                    autoComplete="off"
                    placeholder="Enter your code"
                    required
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition placeholder:text-slate-400 focus:border-sky-800 focus:bg-white focus:ring-4 focus:ring-sky-900/10"
                  />
                </div>
              </div>

              {error && (
                <p
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
                  role="alert"
                >
                  {error}
                </p>
              )}
              {message && (
                <p
                  className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700"
                  role="status"
                >
                  {message}
                </p>
              )}
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-900 px-5 py-3 font-semibold text-white transition hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? "Creating account..." : "Create account"}
                {!isSubmitting && <ArrowRight size={17} />}
              </button>
              <p className="text-center text-sm text-slate-500">
                Already have an account?{" "}
                <Link
                  to="/login"
                  className="font-semibold text-sky-900 hover:underline"
                >
                  Sign in
                </Link>
              </p>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}

export default RegisterForm;