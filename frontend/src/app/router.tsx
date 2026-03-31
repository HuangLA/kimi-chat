import { createBrowserRouter } from "react-router-dom";
import { ProtectedRoute, PublicOnlyRoute } from "@/app/RouteGuards";
import AppErrorPage from "@/pages/AppErrorPage";
import ChatPage from "@/pages/ChatPage";
import LoginPage from "@/pages/LoginPage";
import NotFoundPage from "@/pages/NotFoundPage";
import RegisterPage from "@/pages/RegisterPage";
import SettingsPage from "@/pages/SettingsPage";

export const router = createBrowserRouter([
  {
    element: <ProtectedRoute />,
    errorElement: <AppErrorPage />,
    children: [
      {
        path: "/",
        element: <ChatPage />,
      },
      {
        path: "/settings",
        element: <SettingsPage />,
      },
    ],
  },
  {
    element: <PublicOnlyRoute />,
    errorElement: <AppErrorPage />,
    children: [
      {
        path: "/login",
        element: <LoginPage />,
      },
      {
        path: "/register",
        element: <RegisterPage />,
      },
    ],
  },
  {
    path: "*",
    element: <NotFoundPage />,
    errorElement: <AppErrorPage />,
  },
]);
