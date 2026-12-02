import Link from "next/link";
import { Apple, ArrowRight, LogIn, Building2, ClipboardSignature, Dumbbell, HeartHandshake, Smartphone } from "lucide-react";

const PERFIS = [
  { href: "/aluno/", titulo: "Sou aluno", texto: "Faça check-in, veja o treino do dia, registre cargas e acompanhe sua evolução.", icone: Smartphone, destaque: true },
  { href: "/painel/", titulo: "Sou dono ou recepção", texto: "Veja quem está perto de cancelar, fale com o aluno no WhatsApp e acompanhe o financeiro.", icone: Building2 },
  { href: "/personal/", titulo: "Sou personal", texto: "Monte treinos, faça avaliações físicas e veja quem precisa de atenção.", icone: Dumbbell },
  { href: "/nutricionista/", titulo: "Sou nutricionista", texto: "Crie planos alimentares, registre consultas e controle os retornos.", icone: Apple },
];

const JORNADA = [
  { t: "Matrícula online", d: "Plano, anamnese e pagamento em 4 passos" },
  { t: "Avaliação física", d: "Medidas e objetivo com o personal" },
  { t: "Treino no app", d: "Divisões, cargas e check-in" },
  { t: "Plano alimentar", d: "Refeições e retornos com a nutri" },
  { t: "Retenção", d: "Alerta antes do aluno desistir" },
];

export default function Inicio() {
  return (
    <main className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
      <section className="relative isolate my-5 overflow-hidden rounded-[2rem] bg-gradient-to-br from-slate-950 via-blue-950 to-marca-800 px-6 py-10 shadow-2xl shadow-blue-950/15 sm:my-8 sm:px-10 sm:py-14 lg:px-14">
        <span aria-hidden="true" className="absolute -right-20 -top-28 -z-10 h-96 w-96 rounded-full border border-white/10 bg-white/[0.04]" />
        <span aria-hidden="true" className="absolute -right-5 top-8 -z-10 h-56 w-56 rounded-full border border-sky-200/10" />
        <div className="max-w-3xl">
        <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-sm font-medium text-sky-100 backdrop-blur">
          <HeartHandshake size={16} aria-hidden="true" /> Mais cuidado. Mais resultados.
        </p>
        <h1 className="mt-5 max-w-3xl text-3xl font-bold tracking-tight text-white sm:text-5xl sm:leading-[1.08]">
          Da matrícula ao resultado, com toda a equipe olhando para o mesmo aluno.
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-blue-100 sm:text-lg">
          Academia, personal e nutricionista conectados. O sistema avisa quem está sumindo para a equipe agir antes do cancelamento.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/entrar/" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-white px-5 py-3 font-semibold text-blue-950 shadow-lg shadow-black/10 transition-colors hover:bg-sky-50">
            <LogIn size={18} aria-hidden="true" /> Acessar minha área
          </Link>
          <Link href="/matricula/" className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 font-medium text-white transition-colors hover:bg-white/15">
            <ClipboardSignature size={18} aria-hidden="true" /> Fazer matrícula
          </Link>
        </div>
        </div>
      </section>

      <div className="mt-9 flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-marca-700">Acesso por perfil</p>
          <h2 className="mt-1 text-xl font-bold tracking-tight text-zinc-900 sm:text-2xl">Como você quer entrar?</h2>
        </div>
        <p className="hidden text-sm text-zinc-500 sm:block">Escolha sua área para começar</p>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {PERFIS.map((p) => (
          <Link key={p.href} href={`/entrar/?volta=${encodeURIComponent(p.href)}`} className={`group flex min-h-32 gap-4 rounded-3xl border p-5 shadow-[0_8px_30px_-24px_rgba(15,23,42,0.35)] transition duration-200 hover:-translate-y-1 hover:shadow-lg motion-reduce:transform-none ${p.destaque ? "border-marca-200 bg-gradient-to-br from-white to-marca-50/80 ring-1 ring-marca-100" : "border-white/90 bg-white/90 ring-1 ring-zinc-900/5"}`}>
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-marca-100 to-sky-100 text-marca-700">
              <p.icone size={23} aria-hidden="true" />
            </span>
            <span className="flex-1">
              <span className="flex items-center justify-between font-semibold text-zinc-900">
                {p.titulo}
                <ArrowRight size={18} aria-hidden="true" className="text-zinc-300 transition group-hover:translate-x-1 group-hover:text-marca-600" />
              </span>
              <span className="mt-1.5 block text-sm leading-relaxed text-zinc-600">{p.texto}</span>
            </span>
          </Link>
        ))}
      </div>

      <div className="mt-12">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-marca-700">Um só fluxo, toda a equipe</p>
        <h2 className="mt-1 text-xl font-bold tracking-tight text-zinc-900 sm:text-2xl">A jornada do aluno</h2>
      </div>
      <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {JORNADA.map((p, i) => (
          <li key={p.t} className="rounded-2xl border border-white/90 bg-white/80 p-4 shadow-sm ring-1 ring-zinc-900/5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-marca-700 to-sky-500 text-xs font-bold text-white shadow-sm">{String(i + 1).padStart(2, "0")}</span>
            <p className="mt-3 font-semibold text-zinc-900">{p.t}</p>
            <p className="mt-1 text-sm leading-relaxed text-zinc-500">{p.d}</p>
          </li>
        ))}
      </ol>

      {process.env.NODE_ENV !== "production" && (
        <p className="mt-10 rounded-2xl border border-zinc-200/70 bg-white/60 p-4 text-center text-sm text-zinc-500">
          Modo demonstração: os dados ficam salvos só neste navegador. Na tela de entrar há contas de teste de cada perfil.
        </p>
      )}
    </main>
  );
}
