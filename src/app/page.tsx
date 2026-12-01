import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Fio, Ponto } from "@/components/landing/Fio";
import { Novelo } from "@/components/landing/Novelo";
import { BotaoDemo, VoltarAoComeco } from "@/components/landing/BotaoDemo";
import { NOME } from "@/lib/marca";

/*
 * Landing para donos de academia.
 * Estrutura: sete seções (como as sete voltas do labirinto clássico) e um centro, a demonstração.
 * O fio entra pela abertura, corre pelas margens, atravessa entre as seções e termina no botão final.
 * Seções 2 a 7 ainda são o esqueleto: o conteúdo final vem nas próximas etapas.
 */

const largura = "relative mx-auto max-w-6xl px-5 sm:px-10";
const botaoPrincipal = "inline-flex items-center justify-center gap-2 rounded-full bg-tinta px-6 py-3.5 text-[15px] font-medium text-linho transition-colors hover:bg-tinta-2";

/** Passagem entre seções: o fio cruza de um lado para o outro, descendo de leve. */
function Travessia({ n, de }: { n: number; de: "esquerda" | "direita" }) {
  const [a, b] = de === "esquerda" ? ["left-2", "right-2"] : ["right-2", "left-2"];
  return (
    <div aria-hidden className={`${largura} h-28 sm:h-36`}>
      <Ponto n={n} className={`${a} top-[20%]`} />
      <Ponto n={n + 1} className={`${b} top-[80%]`} />
    </div>
  );
}

function Rotulo({ children }: { children: React.ReactNode }) {
  return <p className="text-xs font-medium uppercase tracking-[0.18em] text-tinta-3">{children}</p>;
}

function TituloSecao({ children }: { children: React.ReactNode }) {
  return <h2 className="titulo-suave mt-3 max-w-2xl text-3xl leading-[1.1] text-tinta sm:text-5xl">{children}</h2>;
}

export default function Landing() {
  return (
    <div className="min-h-screen bg-linho font-texto text-tinta selection:bg-fio-claro/50">
      <header className="sticky top-0 z-40 border-b border-linho-3/70 bg-linho/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-5 sm:px-10">
          <Link href="/" className="titulo-suave text-xl text-tinta">{NOME}</Link>
          <div className="ml-auto flex items-center gap-2 sm:gap-4">
            <Novelo />
            <Link href="/entrar/" className="hidden rounded-full px-3 py-2 text-sm text-tinta-2 hover:text-tinta sm:inline-flex">Entrar</Link>
            <BotaoDemo className="rounded-full bg-tinta px-4 py-2 text-sm font-medium text-linho hover:bg-tinta-2">Ver demonstração</BotaoDemo>
          </div>
        </div>
      </header>

      <main>
        <Fio>
          {/* 1. Abertura */}
          <section className={`${largura} pb-10 pt-20 sm:pb-16 sm:pt-32`}>
            <Rotulo>Para academias</Rotulo>
            <h1 className="titulo-suave relative mt-5 max-w-4xl text-[2.9rem] leading-[1.02] sm:text-7xl lg:text-[5.5rem]">
              Ninguém desiste de uma vez
              <span className="relative text-fio">.<Ponto n={0} className="left-1/2 top-[76%]" /></span>
              {/* o fio sai do ponto final e corre pela linha do título até a margem, sem cruzar o texto */}
              <Ponto n={0.5} className="right-0 bottom-[12%]" />
            </h1>
            <p className="mt-7 max-w-xl text-lg leading-relaxed text-tinta-3 sm:text-xl">
              O aluno vai sumindo aos poucos: uma semana sem aparecer, uma mensalidade atrasada, um treino que ficou velho.
              O {NOME} percebe esses sinais e avisa sua equipe enquanto ainda dá tempo.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <BotaoDemo className={botaoPrincipal}>Ver demonstração <ArrowRight size={17} /></BotaoDemo>
              <a href="#como-funciona" className="inline-flex items-center gap-2 rounded-full px-5 py-3.5 text-[15px] font-medium text-tinta-2 hover:text-tinta">Como funciona</a>
            </div>
            <Ponto n={1} className="right-2 bottom-0" />
          </section>

          {/* 2. O problema, em números */}
          <section className={`${largura} py-16`}>
            <Rotulo>O problema</Rotulo>
            <TituloSecao>De cada dez alunos que entram, quatro a seis vão embora em um ano.</TituloSecao>
            <div className="relative mt-14 py-6">
              <Ponto n={2} className="right-0 top-1/2" />
              <Ponto n={3} className="left-0 top-1/2" />
              <ol className="grid grid-cols-5 gap-y-8 sm:grid-cols-10">
                {Array.from({ length: 10 }, (_, i) => (
                  <li key={i} className="flex justify-center">
                    <span className={`block h-14 w-6 rounded-full border border-tinta/70 bg-linho ${i % 2 === 1 ? "opacity-30" : ""}`} />
                  </li>
                ))}
              </ol>
            </div>
            <p className="mt-6 text-sm text-tinta-4">Esboço: as figuras em traço único entram aqui. Fonte do dado a confirmar (ACAD).</p>
          </section>

          {/* 3. Como o sistema percebe */}
          <section id="como-funciona" className={`${largura} scroll-mt-24 py-16`}>
            <Ponto n={4} className="left-2 top-0" />
            <Rotulo>Como percebe</Rotulo>
            <TituloSecao>Cada sinal sozinho parece pouco. Juntos, eles avisam.</TituloSecao>
            <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {["Dias sem treinar", "Frequência caindo", "Mensalidade atrasada", "Treino desatualizado", "Começo de casa"].map((s) => (
                <li key={s} className="rounded-2xl border border-linho-3 bg-linho-2/70 p-5 text-tinta-2">{s}</li>
              ))}
            </ul>
          </section>

          <Travessia n={6} de="esquerda" />

          {/* 4. A equipe segura a outra ponta */}
          <section className={`${largura} py-16`}>
            <Rotulo>A equipe</Rotulo>
            <TituloSecao>Recepção, personal, nutricionista e dono olhando para o mesmo aluno.</TituloSecao>
          </section>

          <Travessia n={9} de="direita" />

          {/* 5. Os primeiros 90 dias */}
          <section className={`${largura} py-16`}>
            <Rotulo>Os primeiros 90 dias</Rotulo>
            <TituloSecao>É no começo que o fio precisa ser segurado com mais força.</TituloSecao>
          </section>

          <Travessia n={12} de="esquerda" />

          {/* 6. O lado do aluno */}
          <section className={`${largura} py-16`}>
            <Rotulo>O aluno</Rotulo>
            <TituloSecao>Para o aluno, é o app do treino. Para você, é o sinal de que ele está vindo.</TituloSecao>
          </section>

          <Travessia n={15} de="direita" />

          {/* 7. Quanto vale um aluno que fica */}
          <section className={`${largura} py-16`}>
            <Rotulo>O resultado</Rotulo>
            <TituloSecao>Quanto vale, por mês, cada aluno que fica.</TituloSecao>
          </section>

          {/* Centro: a demonstração. O fio termina aqui. */}
          <section className={`${largura} pb-28 pt-24 text-center sm:pb-40`}>
            <h2 className="titulo-suave text-4xl sm:text-6xl">Veja com os seus olhos.</h2>
            <p className="mx-auto mt-4 max-w-md text-tinta-3">A demonstração abre o painel do dono com uma academia de exemplo. Nada para instalar.</p>
            {/* o fio desce pela margem e chega ao botão pela lateral, na altura dele */}
            <Ponto n={17} className="left-2 bottom-[calc(7rem+25px)] sm:bottom-[calc(10rem+25px)]" />
            <div className="relative mt-10 inline-block">
              <Ponto n={18} className="-left-16 top-1/2" />
              <Ponto n={19} className="left-0 top-1/2" />
              <BotaoDemo className={botaoPrincipal}>Ver demonstração <ArrowRight size={17} /></BotaoDemo>
            </div>
          </section>
        </Fio>
      </main>

      <footer className="border-t border-linho-3/70">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm text-tinta-3 sm:px-10">
          <span className="titulo-suave text-base text-tinta">{NOME}</span>
          <VoltarAoComeco className="inline-flex items-center gap-2 hover:text-tinta">
            <Novelo className="scale-75" /> Voltar ao começo
          </VoltarAoComeco>
          <span>Feito com um fio só.</span>
        </div>
      </footer>
    </div>
  );
}
