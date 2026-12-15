import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { setUser } from "../redux/authSlice";
import { ArrowRight, CheckSquare } from "lucide-react";
import BrandMark from "./BrandMark";

function formatLockDuration(remainingSeconds) {
  const minutes = Math.max(1, Math.ceil(remainingSeconds / 60));
  return `${minutes} minute${minutes === 1 ? "" : "s"}`;
}

export default function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remainingAttempts, setRemainingAttempts] = useState(null);
  const [remainingLockTime, setRemainingLockTime] = useState("");
  const location = useLocation();
  const [error, setError] = useState(location.state?.authError || "");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const dispatch = useDispatch();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    setRemainingAttempts(null);
    setRemainingLockTime("");

    const normalizedEmail = email.trim();
    if (!normalizedEmail && !password) {
      setError("Please enter your email address and password.");
      return;
    }
    if (!normalizedEmail) {
      setError("Please enter your email address.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalizedEmail, password }),
      });

      const responseText = await response.text();
      let loginResult;
      try {
        loginResult = JSON.parse(responseText);
      } catch {
        loginResult = { message: responseText };
      }

      if (!response.ok) {
        const message =
          loginResult.message ||
          loginResult.errors ||
          loginResult.error ||
          "Unable to sign in. Please try again.";
        setError(message);

        if (Number.isInteger(loginResult.remainingAttempts)) {
          setRemainingAttempts(loginResult.remainingAttempts);
        } else if (response.status === 429 && /locked/i.test(message)) {
          setRemainingAttempts(0);
        }

        if (
          Number.isFinite(loginResult.remainingTime) &&
          loginResult.remainingTime > 0
        ) {
          setRemainingLockTime(
            `You can try again in ${formatLockDuration(
              loginResult.remainingTime,
            )}.`,
          );
        } else if (response.status === 429) {
          const durationMatch = message.match(
            /(?:locked for|try again in)\s+(\d+)\s+(minutes?|seconds?)/i,
          );
          if (durationMatch) {
            const durationInSeconds =
              Number(durationMatch[1]) *
              (/^minute/i.test(durationMatch[2]) ? 60 : 1);
            setRemainingLockTime(
              `You can try again in ${formatLockDuration(durationInSeconds)}.`,
            );
          }
        }
        return;
      }

      const userResponse = await fetch("/api/auth/me", {
        credentials: "include",
        headers: { "Content-Type": "application/json" },
      });
      const userResult = await userResponse.json();

      if (!userResponse.ok) {
        throw new Error(userResult.message || "Unable to verify your login.");
      }
      dispatch(setUser(userResult.user));

      navigate("/dashboard", { replace: true });
    } catch (submitError) {
      // if server is down then show this message
      setError(submitError.message || "Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="min-h-screen bg-[#f5f7fb] p-4 text-slate-900 sm:p-8">
      <div className="mx-auto grid min-h-[calc(100vh-2rem)] max-w-6xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl sm:min-h-[calc(100vh-4rem)] md:grid-cols-2">
        <div className="relative hidden flex-col justify-between overflow-hidden bg-[#080b0f] p-10 text-white md:flex lg:p-14">
          <div className="absolute -right-20 -top-20 h-80 w-80 rounded-full border border-sky-700/40" />
          <div className="absolute -bottom-28 -left-20 h-96 w-96 rounded-full border border-sky-700/30" />
          <Link to="/" className="relative z-10 flex items-center gap-3">
            <BrandMark />
            <span className="text-xl font-bold">Task Management System</span>
          </Link>

          <div className="relative z-10">
            <div className="mb-7 flex h-20 w-20 items-center justify-center rounded-3xl bg-sky-900/70 text-sky-100">
              <CheckSquare size={42} strokeWidth={1.5} />
            </div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-sky-300">
              Make work flow
            </p>
            <h1 className="mt-4 max-w-md text-4xl font-bold leading-tight lg:text-5xl">
              Your work, clearly in view.
            </h1>
            <p className="mt-5 max-w-md leading-7 text-slate-300">
              Keep projects organized, stay on top of tasks, and make progress
              together.
            </p>
          </div>

          <p className="relative z-10 text-sm text-slate-400">
            A clearer way to move work forward.
          </p>
        </div>

        <div className="flex items-center justify-center px-6 py-12 sm:px-12 lg:px-16">
          <div className="w-full max-w-md">
            <Link
              to="/"
              className="mb-10 inline-flex items-center gap-2 text-lg font-bold md:hidden"
            >
              <BrandMark />
              Task Management System
            </Link>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-sky-800">
              Welcome back
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight">
              Sign in to your account
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Enter your details to continue to your workspace.
            </p>

            <form onSubmit={handleSubmit} className="mt-8 space-y-5">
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
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-sky-800 focus:bg-white focus:ring-4 focus:ring-sky-900/10"
                  placeholder="name@company.com"
                />
              </div>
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
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-sky-800 focus:bg-white focus:ring-4 focus:ring-sky-900/10"
                />
                <div className="mt-2 flex justify-end">
                  <Link
                    to="/forgot-password"
                    className="text-sm font-medium text-sky-800 hover:underline"
                  >
                    Forgot Password?
                  </Link>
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
              {remainingAttempts !== null && (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
                  role="alert"
                >
                  {remainingAttempts} login attempt
                  {remainingAttempts === 1 ? "" : "s"} remaining.
                </p>
              )}
              {remainingLockTime && (
                <p
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
                  role="status"
                >
                  {remainingLockTime}
                </p>
              )}
              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-900 px-5 py-3 font-semibold text-white transition hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Signing in..." : "Sign in"}
                {!loading && <ArrowRight size={17} />}
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
