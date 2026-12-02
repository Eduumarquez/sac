"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Apple, Building2, ClipboardSignature, Dumbbell, LogIn, LogOut, Menu, RotateCcw, ScanLine, ShieldCheck, Smartphone, Stethoscope, X } from "lucide-react";
import { reiniciarDemo } from "@/lib/db";
import { ACESSO, NOME_PAPEL, sair, useSessao } from "@/lib/sessao";
import { sairDoSupabase } from "@/lib/supabase/auth";
import { Confirmacao, avisar } from "./ui";

export const AREAS = [
  { href: "/admin/", rotulo: "Admin da plataforma", icone: ShieldCheck },
  { href: "/matricula/", rotulo: "Matrícula", icone: ClipboardSignature },
  { href: "/painel/", rotulo: "Academia", icone: Building2 },
  { href: "/recepcao/", rotulo: "Recepção", icone: ScanLine },
  { href: "/personal/", rotulo: "Personal", icone: Dumbbell },
  { href: "/nutricionista/", rotulo: "Nutricionista", icone: Apple },
  { href: "/fisioterapia/", rotulo: "Fisioterapia", icone: Stethoscope },
  { href: "/aluno/", rotulo: "App do aluno", icone: Smartphone },
];

export function Cabecalho() {
  const caminho = usePathname() ?? "/";
  const [menu, setMenu] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const sessao = useSessao();
  const router = useRouter();
  const areas = sessao ? AREAS.filter((a) => ACESSO[sessao.papel].includes(a.href)) : [];
  const ativa = areas.find((a) => caminho.startsWith(a.href.replace(/\/$/, "")));
  const demo = sessao?.papel === "demo";
  useEffect(() => setMenu(false), [caminho]);
  useEffect(() => {
    if (!menu) return;
    const fecharComEscape = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") setMenu(false);
    };
    window.addEventListener("keydown", fecharComEscape);
    return () => window.removeEventListener("keydown", fecharComEscape);
  }, [menu]);
  async function fazerSaida() {
    const erro = await sairDoSupabase();
    if (erro) { avisar(erro); return; }
    sair();
    setMenu(false);
    router.push("/entrar/");
    avisar("Você saiu");
  }

  return (
    <header className="sticky top-0 z-40 border-b border-white/70 bg-white/85 shadow-[0_8px_30px_-24px_rgba(15,23,42,0.35)] backdrop-blur-xl">
      <div className="mx-auto flex min-h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
        <Link href="/" aria-label="SAC, início" className="flex shrink-0 items-center gap-2.5 font-bold text-zinc-900">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-marca-700 to-sky-500 text-base text-white shadow-md shadow-marca-700/20">S</span>
          <span className="hidden sm:block">
            <span className="block leading-tight">SAC</span>
            <span className="block text-[10px] font-medium tracking-wide text-zinc-400">GESTÃO EM MOVIMENTO</span>
          </span>
        </Link>

        {ativa && (
          <span className={`flex min-w-0 items-center gap-2 rounded-full bg-marca-50 px-3 py-1.5 text-sm font-semibold text-marca-800 ${areas.length > 1 ? "xl:hidden" : ""}`}>
            <ativa.icone size={16} className="shrink-0 text-marca-600" />
            <span className="truncate">{ativa.rotulo}</span>
          </span>
        )}

        <nav aria-label="Áreas do sistema" className="ml-3 hidden min-w-0 flex-1 items-center gap-1 xl:flex">
          {areas.length > 1 && areas.map((a) => {
            const on = a === ativa;
            return (
              <Link key={a.href} href={a.href} aria-current={on ? "page" : undefined} className={`flex min-h-10 shrink-0 items-center gap-2 rounded-xl border px-3 text-[13px] transition-colors ${on ? "border-marca-100 bg-marca-50 font-semibold text-marca-800" : "border-transparent text-zinc-600 hover:border-zinc-200 hover:bg-white hover:text-zinc-900"}`}>
                <a.icone size={16} aria-hidden="true" /> {a.rotulo}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-1">
          {demo && (
            <button onClick={() => setConfirmar(true)} title="Reiniciar demonstração" aria-label="Reiniciar demonstração" className="hidden h-10 w-10 items-center justify-center rounded-xl text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 sm:flex">
              <RotateCcw size={16} />
            </button>
          )}
          {sessao && !demo && (
            <span className="flex items-center gap-2 rounded-full border border-zinc-200/80 bg-white/80 py-1 pl-1 pr-3" aria-label={`${sessao.nome}, ${NOME_PAPEL[sessao.papel]}`}>
              <span aria-hidden="true" className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-marca-100 to-sky-100 text-sm font-bold text-marca-800">
                {sessao.nome.trim().charAt(0).toLocaleUpperCase("pt-BR")}
              </span>
              <span className="hidden flex-col leading-tight sm:flex">
                <span className="max-w-28 truncate text-xs font-semibold text-zinc-800">{sessao.nome}</span>
                <span className="text-[10px] text-zinc-500">{NOME_PAPEL[sessao.papel]}</span>
              </span>
            </span>
          )}
          {sessao ? (
            <button onClick={fazerSaida} aria-label="Sair da conta" title="Sair da conta" className="flex h-10 w-10 items-center justify-center rounded-xl text-zinc-500 transition-colors hover:bg-rose-50 hover:text-rose-700">
              <LogOut size={17} />
            </button>
          ) : sessao === null && caminho !== "/entrar/" && (
            <Link href="/entrar/" className="flex min-h-10 items-center gap-1.5 rounded-xl bg-marca-700 px-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-marca-800">
              <LogIn size={16} /> Entrar
            </Link>
          )}
          {areas.length > 1 && (
            <button onClick={() => setMenu(!menu)} aria-label={menu ? "Fechar menu de áreas" : "Abrir menu de áreas"} aria-expanded={menu} aria-controls="menu-areas" className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-700 transition-colors hover:bg-zinc-50 xl:hidden">
              {menu ? <X size={22} /> : <Menu size={22} />}
            </button>
          )}
        </div>
      </div>

      {menu && (
        <div id="menu-areas" className="animar-entrada border-t border-zinc-100 bg-white/95 px-4 pb-5 pt-4 shadow-xl xl:hidden">
          <div className="mx-auto max-w-7xl">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-zinc-900">Acesse sua área</p>
                <p className="text-xs text-zinc-500">{demo ? "Explore as áreas do sistema" : `Olá, ${sessao?.nome.split(" ")[0]}`}</p>
              </div>
              {demo && (
                <button onClick={() => setConfirmar(true)} className="flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-100">
                  <RotateCcw size={16} /> Reiniciar
                </button>
              )}
            </div>
            <nav aria-label="Áreas do sistema" className="grid gap-2 sm:grid-cols-2">
            {areas.map((a) => (
              <Link key={a.href} href={a.href} aria-current={a === ativa ? "page" : undefined} className={`flex min-h-14 items-center gap-3 rounded-2xl border px-4 py-3 transition-colors ${a === ativa ? "border-marca-200 bg-marca-50 text-marca-900" : "border-zinc-200 bg-white text-zinc-700 hover:border-marca-200 hover:bg-marca-50/50"}`}>
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${a === ativa ? "bg-white text-marca-700 shadow-sm" : "bg-zinc-100 text-zinc-600"}`}>
                  <a.icone size={19} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{a.rotulo}</span>
                  {a === ativa && <span className="mt-0.5 block text-xs text-marca-700">Área atual</span>}
                </span>
                {a === ativa && <span aria-hidden="true" className="h-2 w-2 rounded-full bg-emerald-500" />}
              </Link>
            ))}
            </nav>
          </div>
        </div>
      )}

      <Confirmacao
        aberta={confirmar}
        titulo="Reiniciar a demonstração?"
        texto="Matrículas, treinos e registros feitos neste navegador serão apagados e os dados de exemplo voltam ao início."
        rotuloConfirmar="Reiniciar"
        perigoso
        aoConfirmar={() => { reiniciarDemo(); avisar("Demonstração reiniciada"); }}
        aoFechar={() => setConfirmar(false)}
      />
    </header>
  );
}
