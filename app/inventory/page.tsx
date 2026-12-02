"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function RedirectToErp() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/erp/inventory");
  }, [router]);
  return (
    <div className="min-h-screen bg-[#F6EBD5] flex items-center justify-center p-6 text-sm text-[#3D2118]">
      Redirecting to Nellai Kari Virundhu ERP...
    </div>
  );
}
