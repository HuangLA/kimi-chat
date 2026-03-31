import { Navigate, Outlet } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";

export function ProtectedRoute() {
  const token = useAuthStore((state) => state.token);
  return token ? <Outlet /> : <Navigate to="/login" replace />;
}

export function PublicOnlyRoute() {
  const token = useAuthStore((state) => state.token);
  return token ? <Navigate to="/" replace /> : <Outlet />;
}

