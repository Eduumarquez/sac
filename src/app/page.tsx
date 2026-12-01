import Link from "next/link";
import { ArrowDown, ArrowRight } from "lucide-react";
import { Fio, Ponto } from "@/components/landing/Fio";
import { Novelo } from "@/components/landing/Novelo";
import { BotaoDemo, VoltarAoComeco } from "@/components/landing/BotaoDemo";
import { Abertura, scriptAbertura } from "@/components/landing/Abertura";
import { FioDoCursor, Recados, Revelador, SecaoAtual } from "@/components/landing/Detalhes";
import { Colunata } from "@/components/landing/Colunata";
import { Tensao } from "@/components/landing/Tensao";
import { Equipe } from "@/components/landing/Equipe";
import { Jornada } from "@/components/landing/Jornada";
import { CheckIn } from "@/components/landing/CheckIn";
import { Calculadora } from "@/components/landing/Calculadora";
import { NOME } from "@/lib/marca";

/*
 * Landing para donos de academia.
 *
 * Sete seções, numeradas em grego (Α΄ a Ζ΄), como as sete voltas do labirinto clássico,
 * e um centro: a demonstração. Um único fio sai do ponto final do título, corre pelas margens,
 * cruza entre as seções e termina dando um nó em volta do botão final.
 */

const largura = "relative mx-auto max-w-6xl px-5 sm:px-10";
const botaoPrincipal = "inline-flex items-center justify-center gap-2 rounded-full bg-tinta px-7 py-4 text-[15px] font-medium text-linho transition-colors hover:bg-fio";

/** Passagem entre seções: o fio cruza de um lado para o outro, descendo de leve. */
function Travessia({ n, de }: { n: number; de: "esquerda" | "direita" }) {
  const [a, b] = de === "esquerda" ? ["left-2", "right-2"] : ["right-2", "left-2"];
  return (
    <div aria-hidden className={`${largura} h-24 sm:h-32`}>
      <Ponto n={n} className={`${a} top-[15%]`} />
      <Ponto n={n + 1} className={`${b} top-[85%]`} />
    </div>
  );
}

/** Cabeça de seção: numeral grego, rótulo e título. */
function Cabeca({ numeral, rotulo, children, escuro }: { numeral: string; rotulo: string; children: React.ReactNode; escuro?: boolean }) {
  return (
    <div className="revelar">
      <p className={`flex items-baseline gap-3 text-xs uppercase tracking-[0.22em] ${escuro ? "text-linho/50" : "text-tinta-3"}`}>
        <span className="titulo-suave text-base normal-case tracking-normal text-fio">{numeral}</span>
        {rotulo}
      </p>
      <h2 className={`titulo-suave mt-4 max-w-3xl text-[2.1rem] leading-[1.05] sm:text-5xl lg:text-6xl ${escuro ? "text-linho" : "text-tinta"}`}>{children}</h2>
    </div>
  );
}

/** A faixa que corre entre a abertura e o problema, como o friso de um templo. */
function Friso() {
  const itens = ["Não existe caminho errado", "existe caminho abandonado"];
  const faixa = (
    <div className="flex shrink-0 items-center">
      {[...itens, ...itens].map((t, i) => (
        <span key={i} className="flex items-center">
          <span className={`titulo-suave whitespace-nowrap px-8 text-3xl sm:text-5xl ${i % 2 ? "italic text-fio" : "text-linho"}`}>{t}</span>
          <span className="greca-clara block h-6 w-12 opacity-80" aria-hidden />
        </span>
      ))}
    </div>
  );
  return (
    <div className="relative overflow-hidden bg-tinta py-7 sm:py-9">
      <p className="sr-only">Não existe caminho errado, existe caminho abandonado.</p>
      <div aria-hidden className="correr flex w-max" style={{ ["--duracao" as string]: "48s" }}>{faixa}{faixa}</div>
    </div>
  );
}

export default function Landing() {
  return (
    <div className="min-h-screen overflow-x-clip bg-linho font-texto text-tinta selection:bg-fio selection:text-linho">
      <script dangerouslySetInnerHTML={{ __html: scriptAbertura }} />
      <Abertura />
      <FioDoCursor />
      <Revelador />
      <Recados />

      <header className="sticky top-0 z-40 border-b border-linho-3/60 bg-linho/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-5 sm:px-10">
          <Link href="/" className="titulo-suave text-2xl tracking-tight text-tinta">{NOME}</Link>
          <div className="ml-auto flex items-center gap-2 sm:gap-5">
            <SecaoAtual />
            <Novelo />
            <Link href="/entrar/" className="hidden rounded-full px-2 py-2 text-sm text-tinta-2 hover:text-tinta sm:inline-flex">Entrar</Link>
            <BotaoDemo className="rounded-full bg-tinta px-4 py-2 text-sm font-medium text-linho transition-colors hover:bg-fio">Ver demonstração</BotaoDemo>
          </div>
        </div>
      </header>

      <main>
        <Fio>
          {/* Α΄ Abertura */}
          <section data-secao="Α΄" data-nome="Início" className={`${largura} flex min-h-[calc(100svh-4rem)] flex-col pb-12 pt-14 sm:pt-20`}>
            <p className="surgir flex items-baseline gap-3 text-xs uppercase tracking-[0.22em] text-tinta-3" style={{ ["--atraso" as string]: "100ms" }}>
              <span className="titulo-suave text-base normal-case tracking-normal text-fio">Α΄</span> Para academias
            </p>
            <h1 className="titulo-suave relative mt-6 text-[clamp(3.1rem,9.2vw,8.6rem)] leading-[0.95] tracking-[-0.035em]">
              <span className="linha-titulo"><span>Ninguém desiste</span></span>
              <span className="linha-titulo">
                <span style={{ ["--atraso" as string]: "110ms" }}>
                  de uma <em className="italic">vez</em>
                  <span className="relative text-fio">.<Ponto n={0} className="left-1/2 top-[78%]" /></span>
                </span>
              </span>
              {/* o fio sai do ponto final e corre na altura da última linha até a margem, sem cruzar o texto */}
              <Ponto n={0.5} className="right-0 bottom-[16%]" />
            </h1>

            <div className="mt-auto grid gap-10 pt-14 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
              <div>
                <p className="surgir max-w-xl text-lg leading-relaxed text-tinta-3 sm:text-xl" style={{ ["--atraso" as string]: "350ms" }}>
                  O aluno vai sumindo aos poucos: uma semana sem aparecer, uma mensalidade atrasada, um treino que ficou velho.
                  O {NOME} percebe esses sinais e avisa sua equipe enquanto ainda dá tempo.
                </p>
                <div className="surgir mt-8 flex flex-wrap items-center gap-3" style={{ ["--atraso" as string]: "480ms" }}>
                  <BotaoDemo className={botaoPrincipal}>Ver demonstração <ArrowRight size={17} /></BotaoDemo>
                  <a href="#como-percebe" className="inline-flex items-center gap-2 rounded-full px-5 py-4 text-[15px] font-medium text-tinta-2 hover:text-fio">Como funciona</a>
                </div>
              </div>
              <a href="#problema" className="surgir hidden items-center gap-3 justify-self-end pr-8 text-xs uppercase tracking-[0.22em] text-tinta-3 hover:text-fio lg:flex" style={{ ["--atraso" as string]: "620ms" }}>
                Siga o fio <ArrowDown size={14} />
              </a>
            </div>
            <Ponto n={1} className="right-2 bottom-0" />
          </section>

          <Friso />

          {/* Β΄ O problema */}
          <section id="problema" data-secao="Β΄" data-nome="O problema" className={`${largura} scroll-mt-20 pb-10 pt-24 sm:pt-32`}>
            <Cabeca numeral="Β΄" rotulo="O problema">Uma academia perde alunos como um templo perde colunas: uma de cada vez.</Cabeca>
            <div className="mt-14 grid gap-10 sm:grid-cols-2">
              <div className="revelar border-t border-tinta pt-5">
                <p className="numeros titulo-suave text-7xl tracking-tight sm:text-8xl">40–60<span className="text-fio">%</span></p>
                <p className="mt-3 max-w-sm text-tinta-3">dos alunos saem no primeiro ano, segundo a ACAD Brasil.</p>
              </div>
              <div className="revelar border-t border-tinta pt-5" style={{ ["--atraso" as string]: "120ms" }}>
                <p className="numeros titulo-suave text-7xl tracking-tight sm:text-8xl">1 <span className="text-tinta-4">em</span> 5</p>
                <p className="mt-3 max-w-sm text-tinta-3">vai embora antes de completar 90 dias de casa.</p>
              </div>
            </div>
            <div className="relative mt-20">
              <Ponto n={2} className="right-0 top-[58%]" />
              <Ponto n={3} className="left-0 top-[58%]" />
              <Colunata />
            </div>
            <p className="revelar mt-8 max-w-2xl text-lg text-tinta-3">
              Quando alguém percebe a falta de uma coluna, o teto já está pesando. E nenhuma delas caiu de repente: <span className="text-tinta">cada uma deu sinais antes.</span>
            </p>
          </section>

          {/* Γ΄ Como percebe */}
          <section id="como-percebe" data-secao="Γ΄" data-nome="Como percebe" className={`${largura} scroll-mt-20 py-24`}>
            <Ponto n={4} className="left-2 top-0" />
            <Cabeca numeral="Γ΄" rotulo="Como percebe">Cada sinal sozinho parece pouco. Juntos, eles avisam.</Cabeca>
            <div className="mt-12"><Tensao /></div>
          </section>

          <Travessia n={6} de="esquerda" />

          {/* Δ΄ A equipe: painel escuro, terracota sobre o verniz negro. O fio passa por trás dele. */}
          <section data-secao="Δ΄" data-nome="A equipe" className="px-3 sm:px-6">
            <div className="relative mx-auto max-w-[1240px] rounded-[32px] bg-tinta px-5 py-20 sm:px-10 sm:py-24 lg:px-16">
              <div aria-hidden className="greca-clara absolute inset-x-8 top-6 h-6 opacity-25" />
              <Cabeca numeral="Δ΄" rotulo="A equipe" escuro>Todo mundo segura a outra ponta.</Cabeca>
              <p className="revelar mt-5 max-w-xl text-lg text-linho/60">Recepção, personal, nutricionista e dono olhando para o mesmo aluno, cada um vendo o que é do seu trabalho.</p>
              <div className="mt-14"><Equipe /></div>
              <div aria-hidden className="greca-clara absolute inset-x-8 bottom-6 h-6 opacity-25" />
            </div>
          </section>

          <Travessia n={10} de="direita" />

          {/* Ε΄ Os primeiros 90 dias */}
          <section data-secao="Ε΄" data-nome="90 dias" className={`${largura} py-20`}>
            <Cabeca numeral="Ε΄" rotulo="Os primeiros 90 dias">É no começo que o fio precisa ser segurado com mais força.</Cabeca>
            <p className="revelar mt-5 max-w-2xl text-lg text-tinta-3">A cada visita, a chance de o aluno ficar aumenta. Na quinta, passa de 90%. Por isso o {NOME} acompanha de perto o começo de cada um.</p>
            <div className="mt-16"><Jornada /></div>
            <p className="revelar mt-14 text-center text-sm text-tinta-4">E no centro do caminho, o aluno que ficou.</p>
          </section>

          <Travessia n={12} de="esquerda" />

          {/* ΣΤ΄ O lado do aluno */}
          <section data-secao="ΣΤ΄" data-nome="O aluno" className={`${largura} py-20`}>
            <Cabeca numeral="ΣΤ΄" rotulo="O aluno">Para o aluno, é o app do treino. Para você, é o sinal de que ele está vindo.</Cabeca>
            <p className="revelar mt-5 max-w-xl text-lg text-tinta-3">Toque em &ldquo;Cheguei na academia&rdquo; e veja o que acontece no painel.</p>
            <div className="mt-14"><CheckIn /></div>
          </section>

          <Travessia n={14} de="direita" />

          {/* Ζ΄ O resultado */}
          <section data-secao="Ζ΄" data-nome="O resultado" className={`${largura} py-20`}>
            <Cabeca numeral="Ζ΄" rotulo="O resultado">Quanto vale, por mês, cada aluno que fica.</Cabeca>
            <div className="mt-14"><Calculadora /></div>
          </section>

          {/* O centro: a demonstração. O fio termina aqui, dando um nó em volta do botão. */}
          <section data-secao="◉" data-nome="O centro" className={`${largura} pb-32 pt-28 text-center sm:pb-44`}>
            <div aria-hidden className="greca mx-auto mb-14 h-6 w-48 opacity-30" />
            <h2 className="revelar titulo-suave text-5xl leading-none sm:text-7xl">Veja com os <em className="italic">seus</em> olhos.</h2>
            <p className="revelar mx-auto mt-5 max-w-md text-lg text-tinta-3">A demonstração abre o painel do dono com uma academia de exemplo. Nada para instalar.</p>
            <Ponto n={16} className="left-2 bottom-[calc(8rem+28px)] sm:bottom-[calc(11rem+28px)]" />
            <div className="relative mt-12 inline-block">
              <Ponto n={17} className="-left-20 top-1/2" />
              <Ponto n={18} className="left-0 top-1/2" />
              {/* o nó: o fio dá uma volta completa em torno do botão e cruza por cima do começo */}
              <Ponto n={19} className="left-1/2 -top-4" />
              <Ponto n={20} className="-right-4 top-1/2" />
              <Ponto n={21} className="left-1/2 -bottom-4" />
              <Ponto n={22} className="left-[10%] -top-3" />
              <BotaoDemo className={`${botaoPrincipal} relative`}>Ver demonstração <ArrowRight size={17} /></BotaoDemo>
            </div>
            <p className="mt-6 text-xs uppercase tracking-[0.22em] text-tinta-4">Dados de exemplo · leva dois minutos</p>
          </section>
        </Fio>
      </main>

      <footer className="relative overflow-hidden bg-tinta text-linho">
        <div aria-hidden className="greca-clara h-6 opacity-40" />
        <div className="mx-auto max-w-6xl px-5 pb-10 pt-16 sm:px-10">
          <p aria-hidden className="titulo-suave select-none pb-[0.22em] text-[clamp(5rem,24vw,18rem)] leading-[0.8] tracking-[-0.05em] text-linho">
            μίτος<span className="text-fio">.</span>
          </p>
          <p className="mt-6 max-w-md text-sm leading-relaxed text-linho/60">
            <em className="titulo-suave text-base not-italic text-linho">μίτος</em> é o fio que Ariadne deu a Teseu para ele voltar do labirinto.
            O labirinto de Creta tem um caminho só: não dá para errar, só dá para parar.
          </p>
          <div className="mt-14 flex flex-wrap items-center justify-between gap-6 border-t border-linho/10 pt-6 text-sm text-linho/60">
            <span>{NOME} · 2026</span>
            <VoltarAoComeco className="inline-flex items-center gap-2 hover:text-fio">
              <Novelo className="scale-75" /> Voltar ao começo
            </VoltarAoComeco>
            <Link href="/entrar/" className="hover:text-fio">Entrar</Link>
            <span>Feito com um fio só.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
