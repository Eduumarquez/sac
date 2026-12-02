"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Apple, Building2, ClipboardSignature, Dumbbell, LogIn, LogOut, Menu, RotateCcw, ScanLine, ShieldCheck, Smartphone, Stethoscope, Tags, Users, X } from "lucide-react";
import { reiniciarDemo } from "@/lib/db";
import { ACESSO, NOME_PAPEL, PUBLICAS, sair, useSessao, type Sessao } from "@/lib/sessao";
import { sairDoSupabase } from "@/lib/supabase/auth";
import { Confirmacao, avisar } from "./ui";

type Area = { href: string; rotulo: string; icone: typeof Building2; dono?: string };

export const AREAS: Area[] = [
  { href: "/admin/", rotulo: "Admin da plataforma", icone: ShieldCheck },
  { href: "/painel/", rotulo: "Academia", icone: Building2 },
  { href: "/painel/equipe/", rotulo: "Equipe", icone: Users, dono: "/painel/" },
  { href: "/painel/planos/", rotulo: "Planos", icone: Tags, dono: "/painel/" },
  { href: "/matricula/", rotulo: "Matrícula", icone: ClipboardSignature },
  { href: "/recepcao/", rotulo: "Recepção", icone: ScanLine },
  { href: "/personal/", rotulo: "Personal", icone: Dumbbell },
  { href: "/nutricionista/", rotulo: "Nutricionista", icone: Apple },
  { href: "/fisioterapia/", rotulo: "Fisioterapia", icone: Stethoscope },
  { href: "/aluno/", rotulo: "App do aluno", icone: Smartphone },
];

/** Áreas que a sessão pode abrir. "Equipe" só para o dono (e na demonstração). */
export function areasDa(sessao: Sessao): Area[] {
  return AREAS.filter((a) => {
    if (a.dono) return (sessao.papel === "dono" || sessao.papel === "demo") && ACESSO[sessao.papel].includes(a.dono);
    return ACESSO[sessao.papel].includes(a.href);
  });
}

/** A área mais específica que contém o caminho atual. */
function areaAtual(areas: Area[], caminho: string) {
  const c = caminho.endsWith("/") ? caminho : caminho + "/";
  return [...areas].sort((x, y) => y.href.length - x.href.length).find((a) => c.startsWith(a.href));
}

function Logo() {
  return (
    <Link href="/" aria-label="SAC, início" className="flex shrink-0 items-center gap-2.5 font-bold text-zinc-900">
      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-marca-700 to-sky-500 text-base text-white shadow-md shadow-marca-700/20">S</span>
      <span>
        <span className="block leading-tight">SAC</span>
        <span className="block text-[10px] font-medium tracking-wide text-zinc-400">GESTÃO EM MOVIMENTO</span>
      </span>
    </Link>
  );
}

function useSaida() {
  const router = useRouter();
  return async () => {
    const erro = await sairDoSupabase();
    if (erro) { avisar(erro); return; }
    sair();
    router.push("/entrar/");
    avisar("Você saiu");
  };
}

/** Menu lateral (direita) com as áreas, quem está logado e o botão de sair. */
function MenuLateral({ sessao, areas, caminho, aoReiniciar, aoNavegar }: {
  sessao: Sessao; areas: Area[]; caminho: string; aoReiniciar: () => void; aoNavegar?: () => void;
}) {
  const sairDaConta = useSaida();
  const ativa = areaAtual(areas, caminho);
  const demo = sessao.papel === "demo";
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-3 px-5 pb-4 pt-5">
        <Logo />
        {aoNavegar && (
          <button onClick={aoNavegar} aria-label="Fechar menu" className="flex h-10 w-10 items-center justify-center rounded-xl text-zinc-500 hover:bg-zinc-100"><X size={20} /></button>
        )}
      </div>

      <div className="mx-4 flex items-center gap-3 rounded-2xl border border-zinc-200/80 bg-white p-3 shadow-sm">
        <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-marca-100 to-sky-100 text-sm font-bold text-marca-800">
          {sessao.nome.trim().charAt(0).toLocaleUpperCase("pt-BR")}
        </span>
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block truncate text-sm font-semibold text-zinc-900">{sessao.nome}</span>
          <span className="block truncate text-xs text-zinc-500">{NOME_PAPEL[sessao.papel]}{sessao.academiaNome ? ` · ${sessao.academiaNome}` : ""}</span>
        </span>
      </div>

      <nav aria-label="Áreas do sistema" className="mt-5 flex-1 space-y-1 overflow-y-auto px-3">
        <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Áreas</p>
        {areas.map((a) => {
          const on = a === ativa;
          return (
            <Link
              key={a.href}
              href={a.href}
              onClick={aoNavegar}
              aria-current={on ? "page" : undefined}
              className={`group flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm transition-colors ${on ? "bg-marca-700 font-semibold text-white shadow-md shadow-marca-700/20" : "text-zinc-600 hover:bg-white hover:text-zinc-900 hover:shadow-sm"}`}
            >
              <a.icone size={18} aria-hidden="true" className={on ? "text-white" : "text-zinc-400 group-hover:text-marca-600"} />
              <span className="truncate">{a.rotulo}</span>
            </Link>
          );
        })}
      </nav>

      <div className="space-y-1 border-t border-zinc-200/70 p-3">
        {demo && (
          <button onClick={aoReiniciar} className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm text-zinc-600 hover:bg-white hover:text-zinc-900">
            <RotateCcw size={18} className="text-zinc-400" /> Reiniciar demonstração
          </button>
        )}
        <button onClick={() => void sairDaConta()} className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm text-zinc-600 hover:bg-rose-50 hover:text-rose-700">
          <LogOut size={18} className="text-zinc-400" /> Sair
        </button>
      </div>
    </div>
  );
}

/**
 * Estrutura de todas as páginas. Com alguém logado em uma área interna:
 * conteúdo ocupando a tela e menu fixo à direita (no celular, gaveta pela direita).
 * Em páginas públicas: barra simples no topo.
 */
export function Moldura({ children }: { children: React.ReactNode }) {
  const caminho = usePathname() ?? "/";
  const sessao = useSessao();
  const [gaveta, setGaveta] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const c = caminho.endsWith("/") ? caminho : caminho + "/";
  const areas = sessao ? areasDa(sessao) : [];
  const interna = !!sessao && areas.length > 0 && !PUBLICAS.includes(c);
  const ativa = areaAtual(areas, caminho);

  useEffect(() => setGaveta(false), [caminho]);
  useEffect(() => {
    if (!gaveta) return;
    const fechar = (e: KeyboardEvent) => { if (e.key === "Escape") setGaveta(false); };
    window.addEventListener("keydown", fechar);
    return () => window.removeEventListener("keydown", fechar);
  }, [gaveta]);

  const dialogo = (
    <Confirmacao
      aberta={confirmar}
      titulo="Reiniciar a demonstração?"
      texto="Matrículas, treinos e registros feitos neste navegador serão apagados e os dados de exemplo voltam ao início."
      rotuloConfirmar="Reiniciar"
      perigoso
      aoConfirmar={() => { reiniciarDemo(); avisar("Demonstração reiniciada"); }}
      aoFechar={() => setConfirmar(false)}
    />
  );

  if (!interna) {
    return (
      <>
        <header className="sticky top-0 z-40 border-b border-white/70 bg-white/85 backdrop-blur-xl">
          <div className="flex min-h-16 items-center gap-3 px-4 sm:px-6 lg:px-10">
            <Logo />
            <div className="ml-auto flex items-center gap-2">
              {sessao && areas.length > 0 && (
                <Link href={areas[0].href} className="flex min-h-10 items-center rounded-xl border border-zinc-200 bg-white px-3.5 text-sm font-semibold text-zinc-800 hover:bg-zinc-50">Minha área</Link>
              )}
              {sessao === null && c !== "/entrar/" && (
                <Link href="/entrar/" className="flex min-h-10 items-center gap-1.5 rounded-xl bg-marca-700 px-3.5 text-sm font-semibold text-white shadow-sm hover:bg-marca-800">
                  <LogIn size={16} /> Entrar
                </Link>
              )}
            </div>
          </div>
        </header>
        <div id="conteudo">{children}</div>
        {dialogo}
      </>
    );
  }

  return (
    <div className="flex min-h-screen">
      <div className="min-w-0 flex-1">
        {/* barra do celular e tablet */}
        <header className="sticky top-0 z-30 flex min-h-16 items-center gap-3 border-b border-white/70 bg-white/85 px-4 backdrop-blur-xl sm:px-6 lg:hidden">
          <Logo />
          {ativa && (
            <span className="ml-auto flex min-w-0 items-center gap-2 rounded-full bg-marca-50 px-3 py-1.5 text-sm font-semibold text-marca-800">
              <ativa.icone size={16} className="shrink-0 text-marca-600" />
              <span className="truncate">{ativa.rotulo}</span>
            </span>
          )}
          <button
            onClick={() => setGaveta(true)}
            aria-label="Abrir menu"
            aria-expanded={gaveta}
            aria-controls="menu-gaveta"
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 ${ativa ? "" : "ml-auto"}`}
          >
            <Menu size={22} />
          </button>
        </header>
        <div id="conteudo">{children}</div>
      </div>

      {/* menu fixo à direita no computador */}
      <aside aria-label="Menu" className="sticky top-0 hidden h-screen w-72 shrink-0 border-l border-zinc-200/70 bg-zinc-50/80 backdrop-blur-xl lg:block">
        <MenuLateral sessao={sessao} areas={areas} caminho={caminho} aoReiniciar={() => setConfirmar(true)} />
      </aside>

      {/* gaveta pela direita no celular */}
      {gaveta && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button aria-label="Fechar menu" className="absolute inset-0 bg-zinc-900/30 backdrop-blur-[2px]" onClick={() => setGaveta(false)} />
          <aside id="menu-gaveta" aria-label="Menu" className="animar-gaveta absolute inset-y-0 right-0 w-[min(20rem,88vw)] bg-zinc-50 shadow-2xl">
            <MenuLateral sessao={sessao} areas={areas} caminho={caminho} aoReiniciar={() => setConfirmar(true)} aoNavegar={() => setGaveta(false)} />
          </aside>
        </div>
      )}
      {dialogo}
    </div>
  );
}
