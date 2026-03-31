import { act } from "@testing-library/react";
import { useAuthStore } from "@/stores/authStore";

describe("authStore", () => {
  it("stores and clears session", () => {
    act(() => {
      useAuthStore.getState().setSession("token-123", {
        id: "u1",
        username: "alice",
        created_at: new Date().toISOString(),
      });
    });

    expect(useAuthStore.getState().token).toBe("token-123");
    expect(useAuthStore.getState().user?.username).toBe("alice");

    act(() => {
      useAuthStore.getState().clearSession();
    });

    expect(useAuthStore.getState().token).toBeNull();
  });
});

