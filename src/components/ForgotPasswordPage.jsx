import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import BrandMark from "./BrandMark";

const genericRequestMessage =
  "If an account exists for that email address, a password reset code has been sent.";
const passwordPolicy =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s])\S{8,}$/;

export default function ForgotPasswordPage() {
  const [step, setStep] = useState("email");
  const [email, setEmail] = useState("");
  const [otpDigits, setOtpDigits] = useState(Array(6).fill(""));
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(0);
  const otpInputRefs = useRef([]);
  const redirectTimer = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (resendSeconds === 0) {
      return undefined;
    }

    const timer = window.setTimeout(
      () => setResendSeconds((seconds) => Math.max(0, seconds - 1)),
      1000,
    );
    return () => window.clearTimeout(timer);
  }, [resendSeconds]);

  useEffect(
    () => () => {
      if (redirectTimer.current) {
        window.clearTimeout(redirectTimer.current);
      }
    },
    [],
  );

  async function requestOtp(endpoint) {
    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    setError("");
    setNotice("");
    setLoading(true);

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to send a reset code.");
      }

      setEmail(email.trim());
      setOtpDigits(Array(6).fill(""));
      setStep("otp");
      setNotice(result.message || genericRequestMessage);
      setResendSeconds(60);
      window.setTimeout(() => otpInputRefs.current[0]?.focus(), 0);
    } catch (requestError) {
      setError(requestError.message || "Unable to send a reset code.");
    } finally {
      setLoading(false);
    }
  }

  function updateOtpDigit(index, value) {
    const digit = value.replace(/\D/g, "").slice(-1);
    setOtpDigits((current) =>
      current.map((currentDigit, currentIndex) =>
        currentIndex === index ? digit : currentDigit,
      ),
    );

    if (digit && index < otpInputRefs.current.length - 1) {
      otpInputRefs.current[index + 1]?.focus();
    }
  }

  function handleOtpPaste(event) {
    const pastedDigits = event.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6);

    if (pastedDigits.length === 6) {
      event.preventDefault();
      setOtpDigits(pastedDigits.split(""));
      otpInputRefs.current[5]?.focus();
    }
  }

  async function verifyOtp(event) {
    event.preventDefault();
    setError("");
    setNotice("");

    const otp = otpDigits.join("");
    if (!/^\d{6}$/.test(otp)) {
      setError("Enter the six-digit code sent to your email.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/auth/forgot-password/verify", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp }),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "The code could not be verified.");
      }

      setResetToken(result.resetToken);
      setStep("reset");
    } catch (verificationError) {
      setError(verificationError.message || "The code could not be verified.");
    } finally {
      setLoading(false);
    }
  }

  async function resetPassword(event) {
    event.preventDefault();
    setError("");

    if (!passwordPolicy.test(newPassword)) {
      setError(
        "Password must be at least 8 characters and include uppercase, lowercase, number and special character.",
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/auth/forgot-password/reset", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resetToken, newPassword }),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to reset your password.");
      }

      setStep("success");
      setNotice(result.message || "Your password has been reset successfully.");
      redirectTimer.current = window.setTimeout(
        () => navigate("/login", { replace: true }),
        2500,
      );
    } catch (resetError) {
      setError(resetError.message || "Unable to reset your password.");
    } finally {
      setLoading(false);
    }
  }

  const inputClassName =
    "w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-sky-800 focus:bg-white focus:ring-4 focus:ring-sky-900/10";

  return (
    <section className="flex min-h-screen items-center justify-center bg-[#f5f7fb] p-4 text-slate-900 sm:p-8">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-xl sm:p-8">
        <Link to="/login" className="mb-8 inline-flex items-center gap-2">
          <BrandMark />
          <span className="text-sm font-bold tracking-tight text-slate-900">
            Task Management System
          </span>
        </Link>

        {step === "email" && (
          <>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-sky-800">
              Account recovery
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">
              Forgot password?
            </h1>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Enter your registered email address and we’ll send a reset code
              if an account matches.
            </p>
            <form
              className="mt-8 space-y-5"
              onSubmit={(event) => {
                event.preventDefault();
                requestOtp("/api/auth/forgot-password");
              }}
            >
              <div>
                <label
                  htmlFor="reset-email"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Email address
                </label>
                <input
                  id="reset-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="name@company.com"
                  className={inputClassName}
                />
              </div>
              {error && <ErrorAlert>{error}</ErrorAlert>}
              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-900 px-5 py-3 font-semibold text-white transition hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Sending..." : "Send OTP"}
                {!loading && <ArrowRight size={17} />}
              </button>
            </form>
          </>
        )}

        {step === "otp" && (
          <>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-sky-800">
              Email verification
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">
              Verify your code
            </h1>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Enter the six-digit code sent to <strong>{email}</strong>. The code
              expires in 5 minutes.
            </p>
            {notice && <InfoAlert>{notice}</InfoAlert>}
            <form className="mt-6 space-y-5" onSubmit={verifyOtp}>
              <div>
                <label className="sr-only" htmlFor="otp-digit-0">
                  Six-digit email code
                </label>
                <div className="flex justify-between gap-2 sm:gap-3">
                  {otpDigits.map((digit, index) => (
                    <input
                      key={index}
                      ref={(element) => {
                        otpInputRefs.current[index] = element;
                      }}
                      id={`otp-digit-${index}`}
                      type="text"
                      inputMode="numeric"
                      autoComplete={index === 0 ? "one-time-code" : "off"}
                      aria-label={`Code digit ${index + 1}`}
                      maxLength={1}
                      value={digit}
                      onChange={(event) =>
                        updateOtpDigit(index, event.target.value)
                      }
                      onPaste={handleOtpPaste}
                      className="h-12 w-11 rounded-lg border border-slate-200 bg-slate-50 text-center text-lg font-semibold text-slate-900 outline-none focus:border-sky-800 focus:ring-4 focus:ring-sky-900/10 sm:w-12"
                    />
                  ))}
                </div>
              </div>
              {error && <ErrorAlert>{error}</ErrorAlert>}
              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-900 px-5 py-3 font-semibold text-white transition hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Verifying..." : "Verify OTP"}
              </button>
            </form>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm">
              <button
                type="button"
                disabled={loading || resendSeconds > 0}
                onClick={() => requestOtp("/api/auth/forgot-password/resend")}
                className="font-medium text-sky-800 hover:underline disabled:cursor-not-allowed disabled:text-slate-400 disabled:no-underline"
              >
                {resendSeconds > 0
                  ? `Resend OTP in ${resendSeconds}s`
                  : "Resend OTP"}
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => {
                  setStep("email");
                  setError("");
                  setNotice("");
                }}
                className="text-slate-500 hover:text-slate-800"
              >
                Change email
              </button>
            </div>
          </>
        )}

        {step === "reset" && (
          <>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-sky-800">
              New password
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">
              Reset your password
            </h1>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Use at least 8 characters with uppercase, lowercase, a number, and
              a special character.
            </p>
            <form className="mt-8 space-y-5" onSubmit={resetPassword}>
              <div>
                <label
                  htmlFor="new-password"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  New Password
                </label>
                <input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  className={inputClassName}
                />
              </div>
              <div>
                <label
                  htmlFor="confirm-password"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Confirm Password
                </label>
                <input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  className={inputClassName}
                />
              </div>
              {error && <ErrorAlert>{error}</ErrorAlert>}
              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-900 px-5 py-3 font-semibold text-white transition hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Resetting..." : "Reset Password"}
              </button>
            </form>
          </>
        )}

        {step === "success" && (
          <div className="py-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Password reset complete
            </h1>
            <InfoAlert>{notice}</InfoAlert>
            <p className="mt-4 text-sm text-slate-500">
              Redirecting you to sign in…
            </p>
          </div>
        )}

        {step !== "success" && (
          <Link
            to="/login"
            className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-sky-900"
          >
            <ArrowLeft size={16} />
            Back to sign in
          </Link>
        )}
      </div>
    </section>
  );
}

function ErrorAlert({ children }) {
  return (
    <p
      role="alert"
      className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
    >
      {children}
    </p>
  );
}

function InfoAlert({ children }) {
  return (
    <p
      role="status"
      className="mt-4 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-800"
    >
      {children}
    </p>
  );
}
