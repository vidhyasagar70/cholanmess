"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff, LogIn, Sparkles, UserCheck } from "lucide-react";
import { CustomerShell } from "@/components/customer/customer-shell";
import { useCustomerAuth } from "@/hooks/use-customer-auth";
import { toast } from "sonner";

const signInSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
  rememberMe: z.boolean(),
});

type SignInFormValues = z.infer<typeof signInSchema>;

export default function CustomerSignInPage() {
  const router = useRouter();
  const { hasHydrated, isCustomerAuthenticated, loginCustomer } =
    useCustomerAuth();
  const [showPwd, setShowPwd] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<SignInFormValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      email: "customer@demo.com",
      password: "customer123",
      rememberMe: true,
    },
  });

  useEffect(() => {
    if (hasHydrated && isCustomerAuthenticated) {
      router.replace("/customer/menu");
    }
  }, [hasHydrated, isCustomerAuthenticated, router]);

  const onSubmit = (values: SignInFormValues) => {
    const res = loginCustomer(values.email, values.password, values.rememberMe);
    if (!res.ok) {
      toast.error(res.error || "Sign in failed");
      return;
    }
    toast.success("Welcome to Nellai Kari Virundhu Menu!");
    router.push("/customer/menu");
  };

  return (
    <CustomerShell>
      <div className="max-w-md mx-auto my-10 px-4">
        <div className="rounded-3xl bg-[#FFF9EF] border border-[#E5D5BA] shadow-xl p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-2.5">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden border-2 border-[#E5B928] ring-4 ring-[#E5B928]/15 mx-auto shadow-lg bg-[#580707]">
              <img
                src="/images/logo.jpg"
                alt="Nellai Kari Virundhu"
                className="w-full h-full object-cover"
              />
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#780B0B]/10 text-[#780B0B] text-[11px] font-bold">
              <Sparkles className="w-3 h-3" />
              Customer Portal
            </span>
            <h1 className="text-2xl font-bold text-[#3D2118]">Customer Sign In</h1>
            <p className="text-xs text-[#8A7468]">
              Sign in to browse the complete Nellai Kari Virundhu non-veg menu.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1">
                Email Address
              </label>
              <input
                type="email"
                {...register("email")}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DECBAE] text-sm focus:outline-none focus:border-[#780B0B]"
              />
              {errors.email && (
                <p className="text-xs text-[#D43B36] mt-1">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Password</label>
              <div className="relative">
                <input
                  type={showPwd ? "text" : "password"}
                  {...register("password")}
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-white border border-[#DECBAE] text-sm focus:outline-none focus:border-[#780B0B]"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8A7468]"
                >
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-[#D43B36] mt-1">
                  {errors.password.message}
                </p>
              )}
            </div>

            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                {...register("rememberMe")}
                className="accent-[#780B0B]"
              />
              <span>Keep me signed in</span>
            </label>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-[#780B0B] hover:bg-[#580707] text-white text-sm font-bold shadow-md cursor-pointer"
            >
              <LogIn className="w-4 h-4 text-[#E5B928]" />
              Sign In to Menu
            </button>
          </form>

          {/* Demo Customer Quick Sign In */}
          <div className="pt-4 border-t border-[#EFE3CE] space-y-3">
            <button
              type="button"
              onClick={() => {
                setValue("email", "customer@demo.com");
                setValue("password", "customer123");
                const res = loginCustomer("customer@demo.com", "customer123", true);
                if (res.ok) {
                  toast.success("Signed in with Demo Customer account!");
                  router.push("/customer/menu");
                }
              }}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#E5B928]/25 hover:bg-[#E5B928]/40 border border-[#D58A20]/40 text-xs font-bold text-[#3D2118] cursor-pointer"
            >
              <UserCheck className="w-4 h-4 text-[#780B0B]" />
              Quick Demo Customer (customer@demo.com)
            </button>

            <p className="text-center text-xs text-[#8A7468]">
              New to Nellai Kari Virundhu?{" "}
              <Link
                href="/customer/signup"
                className="font-bold text-[#780B0B] hover:underline"
              >
                Create Customer Account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </CustomerShell>
  );
}
