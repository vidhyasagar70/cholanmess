"use client";

import { useMemo } from "react";
import { useErpStore } from "@/lib/storage/use-erp-store";

export function useCustomerAuth() {
  const hasHydrated = useErpStore((s) => s.hasHydrated);
  const currentCustomerId = useErpStore((s) => s.currentCustomerId);
  const customers = useErpStore((s) => s.customers);
  const registerCustomer = useErpStore((s) => s.registerCustomer);
  const loginCustomer = useErpStore((s) => s.loginCustomer);
  const logoutCustomer = useErpStore((s) => s.logoutCustomer);
  const updateCustomerProfile = useErpStore((s) => s.updateCustomerProfile);

  const customer = useMemo(
    () => customers.find((c) => c.id === currentCustomerId) ?? null,
    [customers, currentCustomerId]
  );

  return {
    hasHydrated,
    isCustomerAuthenticated: Boolean(customer),
    customer,
    customers,
    registerCustomer,
    loginCustomer,
    logoutCustomer,
    updateCustomerProfile,
  };
}
