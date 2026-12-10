import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Sidebar from "@/components/common/Sidebar";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AI Document Assistant — Chat with Your PDFs",
  description: "Local Retrieval-Augmented Generation (RAG) Document Assistant",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-slate-50 text-slate-900 font-sans md:h-dvh md:overflow-hidden">
        <div className="flex min-h-dvh flex-col md:h-dvh md:flex-row md:overflow-hidden">
          <Sidebar />
          <main className="flex min-h-0 flex-1 flex-col overflow-y-auto md:overflow-hidden">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}