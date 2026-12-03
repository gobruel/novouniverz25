import { Suspense } from "react";
import type { Metadata } from "next";
import { Geist, Geist_Mono, Open_Sans } from "next/font/google";
import { PageLoadingBar } from "@/components/layout/PageLoadingBar";
import { SessionGate } from "@/components/layout/SessionGate";
import { THEME_BOOT } from "@/components/layout/theme";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const openSans = Open_Sans({
  variable: "--font-open-sans",
  subsets: ["latin"],
  weight: ["700", "800"],
  style: ["italic", "normal"],
});

export const metadata: Metadata = {
  title: "UNIVER25",
  description: "Charts musicais colaborativos para grupos de amigos.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${geistSans.variable} ${geistMono.variable} ${openSans.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* Aplica o tema salvo antes de pintar (sem piscar o escuro). */}
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />
      </head>
      <body className="flex min-h-full flex-col">
        {/* usePathname precisa de Suspense para não bloquear rotas dinâmicas (/convite/[codigo]). */}
        <Suspense fallback={null}>
          <PageLoadingBar />
          <SessionGate />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
