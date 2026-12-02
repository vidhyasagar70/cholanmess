"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function RedirectToErpOnlineOrders() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/erp/online-orders");
  }, [router]);
  return (
    <div className="min-h-screen bg-[#F6EBD5] flex items-center justify-center p-6 text-sm text-[#3D2118]">
      Redirecting to Nellai Kari Virundhu Online Orders Panel...
    </div>
  );
}
