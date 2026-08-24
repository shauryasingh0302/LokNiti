import "./globals.css";
import type { Metadata } from "next";
import { TooltipProvider } from "@repo/ui/components/tooltip";
import { Toaster } from "@repo/ui/components/sonner";

export const metadata: Metadata = {
  title: "LokNiti — Jan se Samadhan Tak",
  description:
    "Report civic challenges, match them with student and industry solutions, and track verified impact.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="w-full">
        <TooltipProvider>
          <main className="min-h-[80vh] w-full">{children}</main>
        </TooltipProvider>
        <Toaster />
      </body>
    </html>
  );
}
