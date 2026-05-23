import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "Mini Lead Distribution System",
  description: "A highly concurrent, fair, and idempotent lead allocation engine.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-slate-950 text-slate-100 font-sans">
        <header className="sticky top-0 z-50 w-full glass-panel border-x-0 border-t-0 border-b border-slate-800 bg-slate-900/80">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex h-16 items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-400 to-violet-400 bg-clip-text text-transparent">
                  🎯 LeadDistro
                </span>
                <span className="hidden sm:inline-block rounded-md bg-indigo-950 px-2 py-0.5 text-xs font-semibold text-indigo-300 border border-indigo-800">
                  v1.0.0
                </span>
              </div>
              <nav className="flex space-x-1 sm:space-x-4">
                <a
                  href="/dashboard"
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition"
                >
                  Dashboard
                </a>
                <a
                  href="/request-service"
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition"
                >
                  Request Service
                </a>
                <a
                  href="/test-tools"
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition"
                >
                  Test Tools
                </a>
              </nav>
            </div>
          </div>
        </header>

        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {children}
        </main>

        <footer className="border-t border-slate-900 py-6 text-center text-xs text-slate-500">
          © 2026 LeadDistro. Built for Concurrency, Fairness, and Idempotency.
        </footer>
      </body>
    </html>
  );
}
