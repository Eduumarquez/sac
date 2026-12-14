import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import { Abertura } from "@/components/landing/Abertura";
import { BotaoDemo } from "@/components/landing/BotaoDemo";
import { GradePresenca } from "@/components/landing/GradePresenca";
import { Logo } from "@/components/landing/Logo";
import { Papeis } from "@/components/landing/Papeis";
import { Passos } from "@/components/landing/Passos";
import { Revelar } from "@/components/landing/Revelar";

const sans = Geist({ subsets: ["latin"], variable: "--fonte-sans" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--fonte-mono" });

const SINAIS = ["Uma semana sem aparecer.", "Uma mensalidade atrasada.", "Um treino que ficou velho."];

const JORNADA = [
  { t: "Matrícula online", d: "Plano, anamnese e pagamento em 4 passos" },
  { t: "Avaliação física", d: "Medidas e objetivo com o personal" },
  { t: "Treino no app", d: "Divisões, cargas e check-in" },
  { t: "Plano alimentar", d: "Refeições e retornos com a nutri" },
  { t: "Retenção", d: "Alerta antes do aluno desistir" },
];

export default function Inicio() {
  return (
    <div className={`landing ${sans.variable} ${mono.variable}`}>
      <Abertura />

      <header className="sticky top-0 z-40 border-b border-[var(--linha)]/70 bg-[var(--papel)]/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5">
          <Link href="/" aria-label="Início" className="flex items-center"><Logo tamanho={26} /></Link>
          <nav aria-label="Seções" className="hidden gap-6 text-sm text-[var(--tinta-suave)] md:flex">
            <a href="#como" className="hover:text-[var(--tinta)]">Como funciona</a>
            <a href="#equipe" className="hover:text-[var(--tinta)]">Para a equipe</a>
            <a href="#jornada" className="hover:text-[var(--tinta)]">Jornada</a>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Link href="/entrar/" className="rounded-full px-4 py-2 text-sm text-[var(--tinta-suave)] hover:text-[var(--tinta)]">Entrar</Link>
            <BotaoDemo variante="pequeno" />
          </div>
        </div>
      </header>

      <main>
        {/* hero */}
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-14 sm:pt-20 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:pb-28">
          <div>
            <p className="aparecer font-mono text-xs uppercase tracking-[0.2em] text-[var(--cobalto)]">Retenção para academias</p>
            <h1 className="aparecer mt-5 text-[clamp(2.75rem,7vw,5.25rem)] font-semibold leading-[0.98] tracking-[-0.035em]" style={{ animationDelay: "80ms" }}>
              Ninguém desiste de uma vez.
            </h1>
            <p className="aparecer mt-6 max-w-lg text-lg leading-relaxed text-[var(--tinta-suave)] sm:text-xl" style={{ animationDelay: "160ms" }}>
              O aluno vai sumindo aos poucos. O sistema percebe os sinais e avisa a sua equipe enquanto ainda dá tempo.
            </p>
            <div className="aparecer mt-9 flex flex-wrap items-center gap-4" style={{ animationDelay: "240ms" }}>
              <BotaoDemo />
              <Link href="/matricula/" className="rounded-full px-2 py-3 text-base font-medium underline decoration-[var(--linha)] underline-offset-[6px] hover:decoration-[var(--tinta)]">
                Fazer uma matrícula
              </Link>
            </div>
            <p className="aparecer mt-5 font-mono text-[11px] uppercase tracking-wider text-[var(--tinta-suave)]" style={{ animationDelay: "320ms" }}>
              Sem cadastro · dados de exemplo
            </p>
          </div>
          <div className="aparecer" style={{ animationDelay: "200ms" }}>
            <GradePresenca />
          </div>
        </section>

        {/* os sinais */}
        <section className="border-y border-[var(--linha)] bg-white">
          <div className="mx-auto max-w-6xl px-5 py-24 sm:py-32">
            {SINAIS.map((s, i) => (
              <Revelar key={s} atraso={i * 90}>
                <p className="text-[clamp(2rem,5vw,3.75rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-[var(--tinta)]/25">{s}</p>
              </Revelar>
            ))}
            <Revelar atraso={300}>
              <p className="mt-2 text-[clamp(2rem,5vw,3.75rem)] font-semibold leading-[1.08] tracking-[-0.03em]">
                O sistema percebe <span className="text-[var(--cobalto)]">enquanto ainda dá tempo.</span>
              </p>
            </Revelar>
          </div>
        </section>

        {/* como funciona */}
        <section id="como" className="mx-auto max-w-6xl scroll-mt-16 px-5 pt-24 sm:pt-32">
          <Revelar>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--cobalto)]">Como funciona</p>
            <h2 className="mt-4 max-w-2xl text-4xl font-semibold leading-[1.05] tracking-[-0.03em] sm:text-5xl">Três passos entre o sumiço e a volta.</h2>
          </Revelar>
          <Passos />
        </section>

        {/* equipe */}
        <section id="equipe" className="scroll-mt-16 border-t border-[var(--linha)] bg-white">
          <div className="mx-auto max-w-6xl px-5 py-24 sm:py-32">
            <Revelar>
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--cobalto)]">Para a equipe</p>
              <h2 className="mb-12 mt-4 max-w-2xl text-4xl font-semibold leading-[1.05] tracking-[-0.03em] sm:text-5xl">Toda a equipe olhando para o mesmo aluno.</h2>
            </Revelar>
            <Papeis />
          </div>
        </section>

        {/* jornada */}
        <section id="jornada" className="mx-auto max-w-6xl scroll-mt-16 px-5 py-24 sm:py-32">
          <Revelar>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--cobalto)]">Jornada</p>
            <h2 className="mt-4 max-w-2xl text-4xl font-semibold leading-[1.05] tracking-[-0.03em] sm:text-5xl">Da matrícula ao resultado, num sistema só.</h2>
          </Revelar>
          <ol className="mt-14 grid gap-px overflow-hidden rounded-[28px] border border-[var(--linha)] bg-[var(--linha)] sm:grid-cols-5">
            {JORNADA.map((p, i) => (
              <li key={p.t} className="bg-[var(--papel)] p-6">
                <Revelar atraso={i * 80}>
                  <span className={`font-mono text-sm ${i === JORNADA.length - 1 ? "text-[var(--sinal)]" : "text-[var(--cobalto)]"}`}>{String(i + 1).padStart(2, "0")}</span>
                  <p className="mt-8 font-semibold">{p.t}</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--tinta-suave)]">{p.d}</p>
                </Revelar>
              </li>
            ))}
          </ol>
        </section>

        {/* chamada final */}
        <section className="px-5 pb-5">
          <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[36px] bg-[var(--cobalto)] px-6 py-20 text-white sm:px-14 sm:py-28">
            <div className="grade-fundo" aria-hidden />
            <Logo tamanho={300} cor="rgba(255,255,255,.95)" className="absolute bottom-14 right-14 hidden lg:block" />
            <div className="relative">
              <h2 className="max-w-3xl text-[clamp(2.5rem,6vw,4.5rem)] font-semibold leading-[1] tracking-[-0.035em]">Veja quem está sumindo da sua academia.</h2>
              <p className="mt-6 max-w-lg text-lg text-white/75">Abra a demonstração: uma academia de exemplo, com alunos, equipe e a lista do dia.</p>
              <div className="mt-10 flex flex-wrap items-center gap-4">
                <BotaoDemo variante="claro" />
                <Link href="/entrar/" className="px-2 py-3 font-medium text-white/80 underline decoration-white/30 underline-offset-[6px] hover:text-white">Entrar com uma conta</Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-10 text-sm text-[var(--tinta-suave)]">
        <span className="flex items-center gap-3"><Logo tamanho={20} /> Sistema para academias</span>
        <span className="font-mono text-[11px] uppercase tracking-wider">Modo demonstração · os dados ficam neste navegador</span>
      </footer>
    </div>
  );
}
