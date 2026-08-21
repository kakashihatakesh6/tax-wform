import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Instead - Tax Form Annotation Engine",
  description: "Frictionless drag-and-draw coordinate mapping system for U.S. tax forms.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full">
      <body className="h-full bg-slate-950 text-slate-100 antialiased overflow-hidden">
        {children}
      </body>
    </html>
  );
}
