import type { Metadata } from "next";
import "./globals.css";
import { AppStoreProvider } from "@/components/providers/app-store";
import { AppShell } from "@/components/layout/app-shell";

export const metadata: Metadata = {
  title: "EXPORT DELIVERY CONTROL — Order-to-Delivery Assurance Platform",
  description:
    "Enterprise B2B PoC for tracking export vehicle production, supplier readiness, quality acceptance, delivery batches, and deterministic risk simulations.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        <AppStoreProvider>
          <AppShell>{children}</AppShell>
        </AppStoreProvider>
      </body>
    </html>
  );
}
