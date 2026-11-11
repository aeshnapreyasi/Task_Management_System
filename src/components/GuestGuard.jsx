import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { clearUser, setUser, setLoading } from "../redux/authSlice";

function GuestGuard() {
  const user = useSelector((state) => state.auth.user);
  const loading = useSelector((state) => state.auth.loading);
  const dispatch = useDispatch();
  const [verificationError, setVerificationError] = useState("");

  useEffect(() => {
    if (!loading) return;

    let cancelled = false;
    const controller = new AbortController();

    async function verifySession() {
      try {
        const response = await fetch("/api/auth/me", {
          credentials: "include",
          signal: controller.signal,
        });
        const result = await response.json();

        if (!response.ok) {
          if (response.status === 401) {
            if (!cancelled) dispatch(clearUser());
            return;
          }
          throw new Error(result.message || "Could not verify your session.");
        }

        if (!cancelled) dispatch(setUser(result.user));
      } catch (error) {
        if (!cancelled && error.name !== "AbortError") {
          setVerificationError(
            error.message || "Could not verify your session.",
          );
          dispatch(clearUser());
        }
      } finally {
        if (!cancelled) dispatch(setLoading(false));
      }
    }

    verifySession();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [dispatch, loading]);

  if (loading) {
    return <p>Checking your login...</p>;
  }

  //logged-in users cannot access login/register pages
  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <>
      {verificationError && (
        <p role="alert">{verificationError}</p>
      )}
      <Outlet />
    </>
  );
}

export default GuestGuard;
