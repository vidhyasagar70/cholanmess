"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Eye,
  EyeOff,
  LogIn,
  MapPin,
  Shield,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { getDefaultRouteForUser } from "@/lib/permissions";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
  rememberMe: z.boolean(),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const { hasHydrated, isAuthenticated, user, staff, login, loginAsDemoUser } =
    useAuth();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "admin@demo.com",
      password: "password123",
      rememberMe: true,
    },
  });

  useEffect(() => {
    if (hasHydrated && isAuthenticated && user) {
      router.replace(getDefaultRouteForUser(user));
    }
  }, [hasHydrated, isAuthenticated, user, router]);

  const onSubmit = (values: LoginFormValues) => {
    const res = login(values.email, values.password, values.rememberMe);
    if (!res.ok) {
      toast.error(res.error || "Login failed");
      return;
    }
    const loggedStaff = staff.find(
      (s) => s.email.trim().toLowerCase() === values.email.trim().toLowerCase()
    );
    toast.success(`Welcome back, ${loggedStaff?.name || values.email}!`);
    router.push(getDefaultRouteForUser(loggedStaff));
  };

  const handleQuickDemo = (staffId: string) => {
    const res = loginAsDemoUser(staffId);
    if (!res.ok) {
      toast.error(res.error || "Unable to login as demo user");
      return;
    }
    const member = staff.find((s) => s.id === staffId);
    toast.success(`Signed in as ${member?.name}`);
    router.push(getDefaultRouteForUser(member));
  };

  const activeAccounts = staff.filter((s) => s.status === "active");

  return (
    <div className="min-h-screen bg-[#F6EBD5] flex items-center justify-center p-4 sm:p-6 lg:p-10">
      <div className="w-full max-w-6xl rounded-3xl bg-[#FFF9EF] border border-[#E5D5BA] shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left Heritage & Brand Panel */}
        <div className="lg:col-span-6 bg-[#780B0B] text-white flex flex-col justify-between relative overflow-hidden">
          <div className="relative h-56 sm:h-64 w-full overflow-hidden">
            <img
              src="/images/outside-banner.jpg"
              alt="Nellai Kari Virundhu Exterior"
              className="w-full h-full object-cover opacity-90"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#780B0B] via-[#780B0B]/40 to-transparent" />
            <div className="absolute top-4 left-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#3D2118]/80 border border-[#E5B928]/60 text-[11px] font-semibold text-[#E5B928] backdrop-blur-sm">
              <MapPin className="w-3.5 h-3.5" />
              Vadipatti, Madurai, Tamil Nadu
            </div>
          </div>

          <div className="px-6 sm:px-8 pb-8 -mt-10 relative z-10 flex-1 flex flex-col justify-between space-y-6">
            <div>
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden border-2 border-[#E5B928] ring-4 ring-[#E5B928]/20 shadow-2xl bg-[#580707] shrink-0">
                  <img
                    src="/images/logo.jpg"
                    alt="Nellai Kari Virundhu Emblem"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                    Nellai Kari Virundhu
                  </h1>
                  <p className="text-base sm:text-lg font-semibold text-[#E5B928] font-tamil mt-0.5">
                    நெல்லை கறிவிருந்து • Vadipatti, Madurai
                  </p>
                </div>
              </div>

              <p className="text-sm text-[#F6EBD5]/90 mt-5 leading-relaxed">
                Fast NumPad POS Billing, Kitchen Display System (KDS), Table
                Management, Tamil Menu Operations, and Menu-Based Staff Access ERP.
              </p>
            </div>

            <div className="rounded-2xl overflow-hidden border border-[#E5B928]/35 bg-[#580707]/80 shadow-lg">
              <div className="h-32 w-full overflow-hidden">
                <img
                  src="/images/banner.jpg"
                  alt="Nellai Kari Virundhu Feast"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="px-4 py-3 flex items-center justify-between text-xs">
                <span className="font-tamil font-semibold text-[#E5B928]">
                  வாழை இலை கறிவிருந்து &amp; மதுரை கறி தோசை
                </span>
                <span className="text-[#F6EBD5]/80">Nellai Kari Virundhu ERP</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Login & Demo Account Panel */}
        <div className="lg:col-span-6 p-6 sm:p-8 lg:p-10 flex flex-col justify-center bg-[#FFF9EF]">
          <div className="mb-6">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#780B0B]/10 text-[#780B0B] text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              Nellai Kari Virundhu ERP
            </span>
            <h2 className="text-2xl font-bold text-[#3D2118] mt-2">
              Sign in with Email &amp; Password
            </h2>
            <p className="text-xs text-[#8A7468] mt-1">
              Log in as Super Admin or any Staff Account created in Staff Management.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#3D2118] mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                {...register("email")}
                placeholder="e.g. admin@demo.com or cashier01@demo.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DECBAE] text-sm text-[#3D2118] focus:outline-none focus:ring-2 focus:ring-[#780B0B]/25 focus:border-[#780B0B]"
              />
              {errors.email && (
                <p className="text-xs text-[#D43B36] mt-1">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3D2118] mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  {...register("password")}
                  placeholder="Demo password: password123"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-white border border-[#DECBAE] text-sm text-[#3D2118] focus:outline-none focus:ring-2 focus:ring-[#780B0B]/25 focus:border-[#780B0B]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8A7468] hover:text-[#3D2118]"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-[#D43B36] mt-1">{errors.password.message}</p>
              )}
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 cursor-pointer select-none text-[#3D2118]">
                <input
                  type="checkbox"
                  {...register("rememberMe")}
                  className="w-4 h-4 rounded accent-[#780B0B]"
                />
                <span>Remember me on this device</span>
              </label>
              <span className="text-[#8A7468]">
                Demo pass: <code className="font-semibold text-[#780B0B]">password123</code>
              </span>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#780B0B] hover:bg-[#580707] text-white font-semibold text-sm shadow-md transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Login to Nellai Kari Virundhu ERP</span>
            </button>
          </form>

          {/* Demo Accounts Quick Selection */}
          <div className="mt-7 pt-6 border-t border-[#EFE3CE]">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[#8A7468]">
                Quick Demo Accounts
              </p>
              <span className="text-[11px] text-[#8A7468]">1-Click Switch</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-56 overflow-y-auto pr-1">
              {activeAccounts.map((member) => {
                const isAdmin = member.accountType === "super_admin";
                return (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => {
                      setValue("email", member.email);
                      setValue("password", member.password);
                      handleQuickDemo(member.id);
                    }}
                    className={cn(
                      "flex items-center gap-3 p-3 rounded-xl bg-white border border-[#E5D5BA] hover:border-[#780B0B] hover:bg-[#F6EBD5]/50 text-left transition-all group cursor-pointer"
                    )}
                  >
                    <div
                      className={cn(
                        "w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0 shadow-sm",
                        isAdmin ? "bg-[#780B0B]" : "bg-[#24834A]"
                      )}
                    >
                      {isAdmin ? (
                        <Shield className="w-4 h-4" />
                      ) : (
                        <UserCheck className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-[#3D2118] group-hover:text-[#780B0B] truncate">
                        {member.name}
                      </p>
                      <p className="text-[11px] text-[#8A7468] truncate">
                        {member.email} •{" "}
                        {isAdmin
                          ? "All Menus"
                          : `${member.allowedModules.length} Menus`}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 pt-3 border-t border-[#EFE3CE] flex items-center justify-between text-xs text-[#8A7468]">
              <span>Looking for the customer restaurant menu?</span>
              <Link
                href="/"
                className="font-bold text-[#780B0B] hover:underline"
              >
                Visit Customer Website →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
