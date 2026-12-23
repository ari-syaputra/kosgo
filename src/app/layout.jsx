import { Geist, Geist_Mono } from "next/font/google";
import AuthSessionProvider from "@/components/auth/AuthSessionProvider";
import Navbar from "@/components/navbar";
import AIChatWidget from "@/components/AIChatWidget";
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
  title: "KosGo",
  description: "Cari kos terdekat dengan perhitungan jarak presisi dan rute peta interaktif.",
  icons: {
    icon: "/images/logo.png",
    shortcut: "/images/logo.png",
    apple: "/images/logo.png",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="id" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900 font-sans">
        <AuthSessionProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <AIChatWidget />
        </AuthSessionProvider>
      </body>
    </html>
  );
}