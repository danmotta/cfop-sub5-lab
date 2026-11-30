import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "CFOP Sub-5 Lab — Grimório OLL/PLL & Micro-Sessões",
  description:
    "Centralizador pessoal de 57 OLL e 21 PLL integrado a micro-sessões focadas (≤ 10 min) para eliminar pausas no Cross/F2L e consolidar Última Camada.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${inter.variable} ${jetbrainsMono.variable} dark h-full antialiased`}
    >
      <body className="min-h-full bg-[#09090b] text-zinc-100 font-sans selection:bg-amber-400/25 selection:text-amber-200">
        {children}
      </body>
    </html>
  );
}
