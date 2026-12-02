"use client";

import { useMemo } from "react";
import { useErpStore } from "@/lib/storage/use-erp-store";

export function useAuth() {
  const hasHydrated = useErpStore((s) => s.hasHydrated);
  const currentUserId = useErpStore((s) => s.currentUserId);
  const staff = useErpStore((s) => s.staff);
  const login = useErpStore((s) => s.login);
  const loginAsDemoUser = useErpStore((s) => s.loginAsDemoUser);
  const logout = useErpStore((s) => s.logout);

  const user = useMemo(
    () => staff.find((m) => m.id === currentUserId) ?? null,
    [staff, currentUserId]
  );

  return {
    hasHydrated,
    isAuthenticated: Boolean(user && user.status === "active"),
    user,
    staff,
    login,
    loginAsDemoUser,
    logout,
  };
}
