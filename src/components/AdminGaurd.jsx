import { Navigate, Outlet } from "react-router-dom";
import { useSelector } from "react-redux";

const AdminGaurd = () => {
  const user = useSelector((state) => state.auth.user);

  if(user?.role !== "ADMIN"){
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
};

export default AdminGaurd;