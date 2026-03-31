import { useEffect } from "react";
import { fetchCurrentUser } from "@/api/auth";
import { useAuthStore } from "@/stores/authStore";

export function useAppBootstrap() {
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const clearSession = useAuthStore((state) => state.clearSession);

  useEffect(() => {
    if (!token || user) {
      return;
    }

    let active = true;
    fetchCurrentUser()
      .then((profile) => {
        if (active) {
          setUser(profile);
        }
      })
      .catch(() => {
        if (active) {
          clearSession();
        }
      });

    return () => {
      active = false;
    };
  }, [token, user, setUser, clearSession]);
}

