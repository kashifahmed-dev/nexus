import type { Metadata } from "next";
import { Geist, Big_Shoulders } from "next/font/google";
import "./globals.css";
import nexusLogo from "@/assets/nexus_main_logo.png";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const bigShoulders = Big_Shoulders({
  variable: "--font-big-shoulders",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Nexus-AI",
  description: "Nexus-AI-Frontend",
  icons: { icon: nexusLogo.src },
  verification: {
    google: "TBx0zrBE_RK_RnS5pmHPa9kSwelGWad5LITF2DzU478",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${bigShoulders.variable} h-full antialiased`}
    >
      <body className="h-dvh flex flex-col overflow-hidden bg-brand-base text-white">
        {children}
      </body>
    </html>
  );
}
