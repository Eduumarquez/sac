import { PLANTA } from "./estado";

/**
 * Versão simples, sem 3D: para quem pede menos movimento, não tem WebGL ou usa leitor de tela.
 * Mesmo conteúdo das salas, em lista. (Fase 1: só os nomes; o texto completo vem na fase 2.)
 */
export function SemTresD({ aoVerTresD, aoDemonstrar }: { aoVerTresD?: () => void; aoDemonstrar: () => void }) {
  return (
    <main className="mx-auto max-w-2xl px-6 pb-20 pt-28 text-[#f2f5fc]">
      <h1 className="text-4xl font-semibold leading-tight">Ninguém desiste de uma vez.</h1>
      <p className="mt-4 text-lg text-[#f2f5fc]/75">
        O aluno vai sumindo aos poucos. O sistema percebe os sinais e avisa a sua equipe enquanto ainda dá tempo.
      </p>
      <ol className="mt-10 space-y-3">
        {PLANTA.salas.map((s) => (
          <li key={s.id} className="rounded-2xl border border-white/15 px-5 py-4">
            <span className="mr-3 text-[#f2b544]">{s.numeral}</span>{s.nome}
          </li>
        ))}
      </ol>
      <div className="mt-10 flex flex-wrap gap-3">
        <button type="button" onClick={aoDemonstrar} className="rounded-full bg-[#f2b544] px-6 py-3 font-medium text-[#06163d]">Ver demonstração</button>
        {aoVerTresD && <button type="button" onClick={aoVerTresD} className="rounded-full border border-white/30 px-6 py-3">Ver o labirinto em 3D</button>}
      </div>
    </main>
  );
}
