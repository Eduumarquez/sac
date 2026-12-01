import type { Metadata, Viewport } from "next";
import { Fraunces, Instrument_Sans } from "next/font/google";
import { Cabecalho } from "@/components/Cabecalho";
import { Avisos } from "@/components/ui";
import { Guarda } from "@/components/Guarda";
import "./globals.css";

// Fontes servidas pelo próprio site (funciona no GitHub Pages, sem chamar o Google em tempo de execução).
const fraunces = Fraunces({ subsets: ["latin"], axes: ["SOFT", "WONK", "opsz"], variable: "--fonte-fraunces", display: "swap" });
const instrument = Instrument_Sans({ subsets: ["latin"], variable: "--fonte-instrument", display: "swap" });

export const metadata: Metadata = {
  title: { default: "SAC · Sistema para academias", template: "%s · SAC" },
  description: "O sistema que faz o aluno ficar: da matrícula ao acompanhamento com personal e nutricionista.",
  manifest: `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/manifest.webmanifest`,
};

export const viewport: Viewport = { themeColor: "#1d4ed8", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className={`${fraunces.variable} ${instrument.variable}`} suppressHydrationWarning>
      <body className="min-h-screen bg-zinc-50 text-zinc-900">
        <a href="#conteudo" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2">Pular para o conteúdo</a>
        <Cabecalho />
        <div id="conteudo"><Guarda>{children}</Guarda></div>
        <Avisos />
      </body>
    </html>
  );
}
