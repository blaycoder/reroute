import type { Metadata } from "next";
import { Inter, Fredoka } from "next/font/google";
import { ToastProvider } from "@/components/ui/Toast";
import "katex/dist/katex.min.css";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const display = Fredoka({ subsets: ["latin"], variable: "--display" });

export const metadata: Metadata = {
  title: "ReRoute | Your study space",
  description:
    "Find your next study move with ReRoute. Practise a skill and see your progress.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${display.variable} antialiased`}>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
