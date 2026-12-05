import type { Metadata } from "next";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import { navLinks } from "@/data/navigation";
import { getCurrentUser } from "@/lib/auth";
import { dashboardPath } from "@/lib/session-paths";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "InternBloom", template: "%s | InternBloom" },
  description: "Discover and apply for student internships in Pakistan with InternBloom.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  const links = [...navLinks, user
    ? { href: dashboardPath(user.role), label: "My workspace" }
    : { href: "/login", label: "Sign in" }];
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body className="flex min-h-screen flex-col font-sans antialiased">
        <a href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-30 focus:rounded-lg focus:bg-sage focus:px-4 focus:py-2 focus:font-semibold focus:text-forest">
          Skip to content
        </a>
        <Navbar links={links} showRegister={!user} />
        <main id="main-content" className="flex-1 pb-16">{children}</main>
        <Footer links={navLinks} />
      </body>
    </html>
  );
}
