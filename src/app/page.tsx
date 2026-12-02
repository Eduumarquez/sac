import Link from "next/link";
import { ArrowRight } from "lucide-react";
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
import { Mundo } from "@/components/site/Mundo";
import { Entrada } from "@/components/site/Entrada";
import { MiniMapa } from "@/components/site/MiniMapa";
import { Corredor, Descida, Sala } from "@/components/site/Trechos";
import { LAB } from "@/components/site/geometria";
import { NOME } from "@/lib/marca";
import { Simbolo } from "@/components/marca/Logo";

/*
 * O site do Mítos: o visitante percorre o labirinto seguindo o fio.
 *
 * Abertura: o símbolo desenhado numa tela azul. Entrada: linhas que chegam de todos os lados e desenham
 * o labirinto, que se ergue em maquete. Depois, a câmera desce até a entrada e o fio leva pelo caminho
 * certo, entre becos sem saída, passando pelas salas (Β΄ a Ζ΄). No centro, a demonstração.
 */

const [problema, percebe, equipe, jornada, aluno, resultado] = LAB.salas;
const TOTAL = LAB.comprimento;
const proxima = (s: (typeof LAB.salas)[number]) => ({ href: `#sala-${s.id}`, rotulo: `${s.numeral} ${s.nome}` });

export default function Site() {
  return (
    <div id="topo" className="min-h-screen overflow-x-clip bg-azul-fundo font-texto text-linho selection:bg-fio selection:text-tinta">
      <script dangerouslySetInnerHTML={{ __html: scriptAbertura }} />
      <Abertura />
      <FioDoCursor />
      <Revelador />
      <Recados />
      <Mundo />

      <header className="fixed inset-x-0 top-0 z-40 bg-gradient-to-b from-azul-fundo/70 to-transparent">
        <div className="mx-auto flex h-16 items-center gap-4 px-5 sm:px-10">
          <Link href="/" className="flex items-center gap-2.5 text-linho">
            <span id="logo-cabecalho" className="block h-7 w-7"><Simbolo className="h-full w-full" /></span>
            <span className="titulo-suave text-xl tracking-tight sm:text-2xl">{NOME}</span>
          </Link>
          <div className="ml-auto flex items-center gap-3 sm:gap-5">
            <SecaoAtual />
            <MiniMapa />
            <Novelo />
            <Link href="/entrar/" className="hidden text-sm text-linho/70 hover:text-linho sm:inline-flex">Entrar</Link>
            <BotaoDemo className="whitespace-nowrap rounded-full bg-linho px-3 py-2 text-xs font-medium text-tinta transition-colors hover:bg-fio sm:px-4 sm:text-sm">
              <span className="sm:hidden">Demonstração</span><span className="hidden sm:inline">Ver demonstração</span>
            </BotaoDemo>
          </div>
        </div>
      </header>

      <main className="relative">
        <Entrada />
        <Descida />

        <Corredor de={0} ate={problema.comprimento} />
        <Sala sala={problema} titulo="Uma academia perde alunos como um templo perde colunas: uma de cada vez." proxima={proxima(percebe)}>
          <div className="grid gap-8 sm:grid-cols-2">
            <div className="revelar border-t border-tinta pt-4">
              <p className="numeros titulo-suave text-6xl tracking-tight sm:text-7xl">40–60<span className="text-fio">%</span></p>
              <p className="mt-2 text-tinta-3">dos alunos saem no primeiro ano, segundo a ACAD Brasil.</p>
            </div>
            <div className="revelar border-t border-tinta pt-4" style={{ ["--atraso" as string]: "120ms" }}>
              <p className="numeros titulo-suave text-6xl tracking-tight sm:text-7xl">1 <span className="text-tinta-4">em</span> 5</p>
              <p className="mt-2 text-tinta-3">vai embora antes de completar 90 dias de casa.</p>
            </div>
          </div>
          <div className="mt-12"><Colunata /></div>
          <p className="revelar mt-8 text-lg text-tinta-3">Nenhuma coluna caiu de repente: <span className="text-tinta">cada uma deu sinais antes.</span></p>
        </Sala>

        <Corredor de={problema.comprimento} ate={percebe.comprimento} />
        <Sala sala={percebe} titulo="Cada sinal sozinho parece pouco. Juntos, eles avisam." proxima={proxima(equipe)}>
          <Tensao />
        </Sala>

        <Corredor de={percebe.comprimento} ate={equipe.comprimento} />
        <Sala sala={equipe} titulo="Todo mundo segura a outra ponta." proxima={proxima(jornada)} escuro>
          <p className="revelar -mt-4 mb-10 max-w-xl text-lg text-linho/60">Recepção, personal, nutricionista e dono olhando para o mesmo aluno, cada um vendo o que é do seu trabalho.</p>
          <Equipe />
        </Sala>

        <Corredor de={equipe.comprimento} ate={jornada.comprimento} />
        <Sala sala={jornada} titulo="É no começo que o fio precisa ser segurado com mais força." proxima={proxima(aluno)}>
          <p className="revelar -mt-4 mb-12 max-w-2xl text-lg text-tinta-3">A cada visita, a chance de o aluno ficar aumenta. Na quinta, passa de 90%. Por isso o {NOME} acompanha de perto o começo de cada um.</p>
          <Jornada />
        </Sala>

        <Corredor de={jornada.comprimento} ate={aluno.comprimento} />
        <Sala sala={aluno} titulo="Para o aluno, é o app do treino. Para você, é o sinal de que ele está vindo." proxima={proxima(resultado)}>
          <p className="revelar -mt-4 mb-10 text-lg text-tinta-3">Toque em &ldquo;Cheguei na academia&rdquo; e veja o que acontece no painel.</p>
          <CheckIn />
        </Sala>

        <Corredor de={aluno.comprimento} ate={resultado.comprimento} />
        <Sala sala={resultado} titulo="Quanto vale, por mês, cada aluno que fica." proxima={{ href: "#centro", rotulo: "◉ O centro" }}>
          <Calculadora />
        </Sala>

        {/* a última volta (a 5ª) leva ao centro */}
        <Corredor de={resultado.comprimento} ate={TOTAL} />

        {/* o centro: a câmera sobe e mostra o caminho inteiro */}
        <section id="centro" data-trecho="centro" data-secao="◉" data-nome="O centro" className="relative z-10 flex min-h-[230vh] flex-col justify-end px-5 pb-[10vh]">
          <div className="mx-auto max-w-2xl rounded-[32px] bg-[radial-gradient(ellipse_at_center,rgba(4,16,46,.88)_55%,rgba(4,16,46,0)_100%)] px-6 py-10 text-center">
            <p className="revelar text-xs uppercase tracking-[0.25em] text-linho/60">Você chegou ao centro</p>
            <h2 className="revelar titulo-suave mt-5 text-5xl leading-none sm:text-7xl">Veja com os <em className="italic">seus</em> olhos.</h2>
            <p className="revelar mx-auto mt-5 max-w-md text-lg text-linho/75">Esse foi o caminho de um aluno com o {NOME}: longo, cheio de curvas e de becos onde dava para desistir, e sem ninguém soltar a outra ponta. A demonstração abre o painel do dono com uma academia de exemplo.</p>
            <div className="revelar mt-10">
              <BotaoDemo className="inline-flex items-center gap-2 rounded-full bg-fio px-8 py-4 text-[15px] font-medium text-tinta transition-colors hover:bg-linho">
                Ver demonstração <ArrowRight size={17} />
              </BotaoDemo>
            </div>
            <p className="mt-6 text-xs uppercase tracking-[0.22em] text-linho/40">Dados de exemplo · leva dois minutos</p>
          </div>
        </section>
      </main>

      <footer className="relative z-10 overflow-hidden bg-azul-fundo text-linho">
        <div aria-hidden className="greca-clara h-6 opacity-40" />
        <div className="mx-auto max-w-6xl px-5 pb-10 pt-16 sm:px-10">
          <p aria-hidden className="titulo-suave select-none pb-[0.22em] text-[clamp(5rem,24vw,18rem)] leading-[0.8] tracking-[-0.05em] text-linho">
            μίτος<span className="text-fio">.</span>
          </p>
          <p className="mt-6 max-w-md text-sm leading-relaxed text-linho/60">
            <em className="titulo-suave text-base not-italic text-linho">μίτος</em> é o fio que Ariadne deu a Teseu.
            Dédalo fez o labirinto para ninguém sair. Com o fio, Teseu saiu.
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
