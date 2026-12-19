import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SolarLens AI | Commercial Solar Intelligence",
  description:
    "AI-powered rooftop analysis, electricity bill extraction, and preliminary solar feasibility assessment.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}