import type { Metadata } from "next";
import { Inter, Noto_Sans_Tamil } from "next/font/google";
import { Toaster } from "sonner";
import { StoreSync } from "@/components/layout/store-sync";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const notoSansTamil = Noto_Sans_Tamil({
  variable: "--font-tamil",
  subsets: ["tamil", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Cholan Mess | சோழன் மெஸ் ERP",
  description:
    "Modern Restaurant Billing & Hotel Management ERP for Cholan Mess (சோழன் மெஸ்), Kulasekarankottai, Vadipatti, Tamil Nadu 625218.",
  icons: {
    icon: "/logo.webp",
    apple: "/logo.webp",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${notoSansTamil.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#F6EBD5] text-[#3D2118] flex flex-col">
        <StoreSync />
        {children}
        <Toaster
          position="top-right"
          richColors
          toastOptions={{
            style: {
              fontFamily: "var(--font-inter), var(--font-tamil), sans-serif",
            },
          }}
        />
      </body>
    </html>
  );
}
