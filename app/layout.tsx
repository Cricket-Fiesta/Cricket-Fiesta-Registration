import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import InitialPageLoader from "@/components/InitialPageLoader";

export const metadata: Metadata = {
  title: "Cricket Fiesta '27 - Team & Player Registration",
  description: "Official registration portal for University of Kelaniya CSSA Cricket Tournament. Submit team logos, rosters, and player profiles.",
  icons: {
    icon: "/logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-[#f5f9ff] text-blue-950 min-h-screen">
        <InitialPageLoader />
        <Navbar />
        <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {children}
        </main>
      </body>
    </html>
  );
}
