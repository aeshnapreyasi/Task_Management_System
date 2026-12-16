import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { setUser, clearUser, setLoading } from "../redux/authSlice";

const DirectAccessGarud = () => {
  const [verificationError, setVerificationError] = useState("");
  const dispatch = useDispatch();

  const user = useSelector((state) => state.auth.user);
  const loading = useSelector((state) => state.auth.loading);

  useEffect(() => {
    let cancelled = false;
    let requestController;

    async function verifySession() {
      requestController?.abort();
      requestController = new AbortController();
      const currentRequest = requestController;
      dispatch(setLoading(true));

      try {
        const response = await fetch("/api/auth/me", {
          credentials: "include",
          signal: currentRequest.signal,
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.message ||
              "Your session could not be verified. Please sign in again.",
          );
        }

        if (!cancelled && requestController === currentRequest) {
          dispatch(setUser(result.user));
        }
      } catch (requestError) {
        if (
          !cancelled &&
          requestController === currentRequest &&
          !(requestError instanceof Error && requestError.name === "AbortError")
        ) {
          setVerificationError(
            (requestError instanceof Error && requestError.message) ||
              "Your session could not be verified. Please sign in again.",
          );
          dispatch(clearUser());
        }
      } finally {
        if (!cancelled && requestController === currentRequest) {
          dispatch(setLoading(false));
        }
      }
    }

    const handlePageShow = (event) => {
      if (event.persisted) {
        verifySession();
      }
    };

    verifySession();
    window.addEventListener("pageshow", handlePageShow);

    return () => {
      cancelled = true;
      requestController?.abort();
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, [dispatch]);

  if (loading) return <p>Checking your login...</p>;
  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ authError: verificationError }}
      />
    );
  }

  return <Outlet />;
};

export default DirectAccessGarud;
