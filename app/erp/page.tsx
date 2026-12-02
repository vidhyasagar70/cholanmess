"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { getDefaultRouteForUser } from "@/lib/permissions";

export default function ErpRootPage() {
  const router = useRouter();
  const { hasHydrated, isAuthenticated, user } = useAuth();

  useEffect(() => {
    if (!hasHydrated) return;
    if (isAuthenticated && user) {
      router.replace(getDefaultRouteForUser(user));
    } else {
      router.replace("/erp/login");
    }
  }, [hasHydrated, isAuthenticated, user, router]);

  return (
    <div className="min-h-screen bg-[#F6EBD5] flex flex-col items-center justify-center p-6">
      <div className="w-24 h-24 rounded-3xl overflow-hidden border-2 border-[#E5B928] shadow-xl mb-4 bg-[#580707]">
        <img
          src="/images/logo.jpg"
          alt="Nellai Kari Virundhu"
          className="w-full h-full object-cover"
        />
      </div>
      <p className="text-lg font-bold text-[#780B0B] font-tamil">
        நெல்லை கறிவிருந்து
      </p>
      <p className="text-xs text-[#8A7468] mt-1">
        Opening Nellai Kari Virundhu ERP...
      </p>
    </div>
  );
}
