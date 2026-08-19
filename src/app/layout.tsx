import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ReminderNotifier } from "@/components/reminder-notifier";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Catatan Tugas Harian",
  description: "Kelola tugas, pengingat, meeting, dan keluhan dalam satu aplikasi.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <ReminderNotifier />
        <Toaster position="top-right" closeButton />
      </body>
    </html>
  );
}
