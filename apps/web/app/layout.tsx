import type { Metadata } from "next";
// @ts-ignore-next-line
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import Layout from "@/components/layout";
import { Providers } from "@/components/providers";
import { Toaster } from "sonner";
import { Raleway } from "next/font/google";
export const metadata: Metadata = {
  title: "Everything OS",
  description:
    "Everything OS: Your unified lifestyle dashboard. Track, search, and manage your digital life in one place.",
};

const font = Raleway({
  subsets: ["latin"],
  weight: ["100", "200", "300", "400", "500", "600", "700", "800", "900"],
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={font.className}>
      <head />
      <body>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <Providers>
            <Layout>{children}</Layout>
            <Toaster richColors position="bottom-right" />
          </Providers>
        </ThemeProvider>
      </body>
    </html>
  );
}
