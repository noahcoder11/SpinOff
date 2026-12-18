import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "SpinOff — Home for the Khan Academy Computer Programming Community",
  description:
    "Create, spin off, and share Processing.js, HTML/CSS/JS, and SQL programs. Preserving the Khan Academy Computer Programming community.",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#090d16] text-slate-100 flex flex-col">
        <Navbar initialUser={user} />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-slate-800/80 bg-[#070a12] py-8 mt-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-400">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-emerald-500/20 text-emerald-400 font-bold text-xs">
                S
              </span>
              <span className="font-semibold text-slate-200">SpinOff</span>
              <span>· Open-source home for the KA Computing community</span>
            </div>
            <div className="flex items-center gap-5 text-xs">
              <span>Runtimes: PJS · Webpage · SQL · Extensible</span>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
