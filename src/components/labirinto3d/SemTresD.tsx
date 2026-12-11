import { PLANTA } from "./estado";

/**
 * Versão simples, sem 3D: para celular (por enquanto), para quem pede menos movimento, para quem
 * não tem WebGL e para leitores de tela. Mesmo conteúdo das câmaras, em lista.
 */
export function SemTresD({ aoDemonstrar, aviso }: { aoDemonstrar: () => void; aviso?: string }) {
  return (
    <main className="min-h-screen bg-[#0a0604] px-6 pb-20 pt-24 text-[#f4e6d4]">
      <div className="mx-auto max-w-2xl">
        <h1 className="text-4xl font-semibold leading-tight">Ninguém desiste de uma vez.</h1>
        <p className="mt-4 text-lg text-[#e9cfae]/75">
          O aluno vai sumindo aos poucos. O sistema percebe os sinais e avisa a sua equipe enquanto ainda dá tempo.
        </p>
        {aviso && <p className="mt-4 text-sm text-[#e9cfae]/55">{aviso}</p>}
        <ol className="mt-10 space-y-3">
          {PLANTA.salas.map((s) => (
            <li key={s.id} className="rounded-xl border border-[#b0805a]/25 px-5 py-4">
              <span className="mr-3 text-[#f2b544]">{s.numeral}</span>{s.nome}
            </li>
          ))}
        </ol>
        <button type="button" onClick={aoDemonstrar} className="mt-10 rounded-full bg-[#f2b544] px-6 py-3 font-medium text-[#1a0f08]">Ver demonstração</button>
      </div>
    </main>
  );
}
