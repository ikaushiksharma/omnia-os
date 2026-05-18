import type { Metadata } from "next";
import Layout from "@/components/layout";

export const metadata: Metadata = {
  title: "Everything OS",
  description:
    "Everything OS: Your unified lifestyle dashboard. Track, search, and manage your digital life in one place.",
};

export default function ProtectedLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <Layout>{children}</Layout>;
}
