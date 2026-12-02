"use client";

import { useCallback } from "react";
import type { ModuleId } from "@/types";
import { hasModuleAccess } from "@/lib/permissions";
import { useAuth } from "./use-auth";

export function usePermissions() {
  const { user } = useAuth();

  // Simplified Menu-Based Access: one permission per module.
  // Second optional parameter kept only for backward compatibility and ignored
  // because all assigned modules grant full CRUD access.
  const can = useCallback(
    (moduleId: ModuleId, _action?: string) => {
      return hasModuleAccess(user, moduleId);
    },
    [user]
  );

  const isSuperAdmin = user?.accountType === "super_admin";

  return {
    user,
    can,
    isSuperAdmin,
    isFounder: isSuperAdmin,
    isKitchenOnly:
      Boolean(user) &&
      !isSuperAdmin &&
      user?.allowedModules.length === 1 &&
      user.allowedModules[0] === "kitchen",
  };
}
