"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { UserPlus } from "lucide-react";
import { CustomerShell } from "@/components/customer/customer-shell";
import { useCustomerAuth } from "@/hooks/use-customer-auth";
import { toast } from "sonner";

const signUpSchema = z
  .object({
    name: z.string().min(2, "Full name is required"),
    email: z.string().email("Enter a valid email address"),
    mobile: z.string().min(10, "Enter a valid 10-digit mobile number"),
    password: z.string().min(4, "Password must be at least 4 characters"),
    confirmPassword: z.string().min(4, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type SignUpFormValues = z.infer<typeof signUpSchema>;

export default function CustomerSignUpPage() {
  const router = useRouter();
  const { hasHydrated, isCustomerAuthenticated, registerCustomer } =
    useCustomerAuth();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignUpFormValues>({
    resolver: zodResolver(signUpSchema),
  });

  useEffect(() => {
    if (hasHydrated && isCustomerAuthenticated) {
      router.replace("/customer/menu");
    }
  }, [hasHydrated, isCustomerAuthenticated, router]);

  const onSubmit = (values: SignUpFormValues) => {
    const res = registerCustomer({
      name: values.name,
      email: values.email,
      mobile: values.mobile,
      password: values.password,
    });
    if (!res.ok) {
      toast.error(res.error || "Registration failed");
      return;
    }
    toast.success("Account created! Welcome to Nellai Kari Virundhu.");
    router.push("/customer/menu");
  };

  return (
    <CustomerShell>
      <div className="max-w-md mx-auto my-10 px-4">
        <div className="rounded-3xl bg-[#FFF9EF] border border-[#E5D5BA] shadow-xl p-6 sm:p-8 space-y-5">
          <div className="text-center space-y-2">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden border-2 border-[#E5B928] ring-4 ring-[#E5B928]/15 mx-auto shadow-lg bg-[#580707]">
              <img
                src="/images/logo.jpg"
                alt="Nellai Kari Virundhu"
                className="w-full h-full object-cover"
              />
            </div>
            <h1 className="text-2xl font-bold text-[#3D2118]">
              Create Customer Account
            </h1>
            <p className="text-xs text-[#8A7468] font-tamil">
              நெல்லை கறிவிருந்து • Register to unlock our complete menu
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold mb-1">
                Customer Name *
              </label>
              <input
                type="text"
                {...register("name")}
                placeholder="e.g. Meenakshi Sundaram"
                className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
              />
              {errors.name && (
                <p className="text-[11px] text-[#D43B36] mt-0.5">{errors.name.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Email Address *
              </label>
              <input
                type="email"
                {...register("email")}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
              />
              {errors.email && (
                <p className="text-[11px] text-[#D43B36] mt-0.5">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Mobile Number *
              </label>
              <input
                type="tel"
                {...register("mobile")}
                placeholder="9842100000"
                className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
              />
              {errors.mobile && (
                <p className="text-[11px] text-[#D43B36] mt-0.5">
                  {errors.mobile.message}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Password *
                </label>
                <input
                  type="password"
                  {...register("password")}
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
                />
                {errors.password && (
                  <p className="text-[11px] text-[#D43B36] mt-0.5">
                    {errors.password.message}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Confirm Password *
                </label>
                <input
                  type="password"
                  {...register("confirmPassword")}
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
                />
                {errors.confirmPassword && (
                  <p className="text-[11px] text-[#D43B36] mt-0.5">
                    {errors.confirmPassword.message}
                  </p>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-[#780B0B] hover:bg-[#580707] text-white text-sm font-bold shadow-md cursor-pointer mt-2"
            >
              <UserPlus className="w-4 h-4 text-[#E5B928]" />
              Create Account &amp; View Menu
            </button>
          </form>

          <p className="text-center text-xs text-[#8A7468] pt-2 border-t border-[#EFE3CE]">
            Already have an account?{" "}
            <Link
              href="/customer/signin"
              className="font-bold text-[#780B0B] hover:underline"
            >
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </CustomerShell>
  );
}
