"use client";

/**
 * Camada de dados das telas.
 * - Com o Supabase configurado: banco de verdade (`banco-real.ts`).
 * - Sem ele: modo demonstração, tudo no localStorage do navegador.
 * As telas usam sempre `useBanco()` e `alterar(fn)`, nos dois modos.
 */
import { useSyncExternalStore } from "react";
import type { BancoDados } from "./tipos";
import { criarBancoDemo } from "./seed";
import { supabaseConfigurado } from "./supabase/client";
import { alterarReal, useBancoReal } from "./banco-real";

const REAL = supabaseConfigurado();

const CHAVE = "sac-db-v1";
const ouvintes = new Set<() => void>();
let cache: BancoDados | null = null;

function carregar(): BancoDados {
  if (cache) return cache;
  try {
    const salvo = localStorage.getItem(CHAVE);
    if (salvo) {
      cache = migrar(JSON.parse(salvo) as BancoDados);
      return cache;
    }
  } catch {
    /* localStorage indisponível: segue só em memória */
  }
  cache = criarBancoDemo();
  salvar(cache);
  return cache;
}

/** Completa coleções que não existiam em versões anteriores do banco salvo. */
function migrar(db: BancoDados): BancoDados {
  const novo = criarBancoDemo();
  return {
    ...db,
    notas: db.notas ?? [], feedbacks: db.feedbacks ?? [],
    coberturas: db.coberturas ?? [], agendamentosCobertura: db.agendamentosCobertura ?? [],
    metas: db.metas ?? novo.metas, cancelamentos: db.cancelamentos ?? [],
    aulas: db.aulas ?? novo.aulas, agendamentos: db.agendamentos ?? novo.agendamentos,
    acessos: db.acessos ?? [], lembretes: db.lembretes ?? [],
    produtos: db.produtos ?? novo.produtos, vendas: db.vendas ?? [], creditos: db.creditos ?? novo.creditos,
    exames: db.exames ?? novo.exames, encaminhamentos: db.encaminhamentos ?? novo.encaminhamentos,
    leads: db.leads ?? [], interacoesComerciais: db.interacoesComerciais ?? [], tarefasComerciais: db.tarefasComerciais ?? [],
    profissionais: db.profissionais.some((p) => p.papel === "fisioterapeuta") ? db.profissionais : [...db.profissionais, ...novo.profissionais.filter((p) => p.papel === "fisioterapeuta")],
    planos: db.planos.some((p) => p.agregador) ? db.planos : [...db.planos, ...novo.planos.filter((p) => p.agregador)],
  };
}

function salvar(db: BancoDados) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(db));
  } catch {
    /* ignora */
  }
}

/** Aplica uma alteração imutável no banco e avisa as telas. */
/** Aplica a alteração; a promessa diz se ela foi gravada (no banco de verdade, pode ser recusada). */
export function alterar(fn: (db: BancoDados) => BancoDados): Promise<boolean> {
  if (REAL) return alterarReal(fn);
  cache = fn(carregar());
  salvar(cache);
  ouvintes.forEach((o) => o());
  return Promise.resolve(true);
}

export function reiniciarDemo() {
  cache = criarBancoDemo();
  salvar(cache);
  ouvintes.forEach((o) => o());
}

function assinar(cb: () => void) {
  ouvintes.add(cb);
  const aoMudarOutraAba = (e: StorageEvent) => {
    if (e.key === CHAVE) {
      cache = null;
      cb();
    }
  };
  window.addEventListener("storage", aoMudarOutraAba);
  return () => {
    ouvintes.delete(cb);
    window.removeEventListener("storage", aoMudarOutraAba);
  };
}

/** Retorna o banco (ou null durante a renderização no servidor). */
export function useBanco(): BancoDados | null {
  const real = useBancoReal(REAL);
  const demo = useSyncExternalStore(assinar, REAL ? () => null : carregar, () => null);
  return REAL ? real : demo;
}

// ---------- pessoa em uso (login de demonstração), uma por tipo ----------

const CHAVE_PERFIL = "sac-perfil-v2";
export type TipoPerfil = "personal" | "nutricionista" | "fisioterapeuta" | "aluno";
const ouvintesPerfil = new Set<() => void>();
let perfilCache: string | undefined;

function lerPerfis(): string {
  if (perfilCache !== undefined) return perfilCache;
  try {
    perfilCache = localStorage.getItem(CHAVE_PERFIL) ?? "{}";
  } catch {
    perfilCache = "{}";
  }
  return perfilCache;
}

export function definirPerfil(p: { tipo: TipoPerfil; id: string }) {
  const atual = JSON.parse(lerPerfis()) as Partial<Record<TipoPerfil, string>>;
  perfilCache = JSON.stringify({ ...atual, [p.tipo]: p.id });
  try {
    localStorage.setItem(CHAVE_PERFIL, perfilCache);
  } catch {
    /* ignora */
  }
  ouvintesPerfil.forEach((o) => o());
}

/** Id da pessoa escolhida para aquele tipo de perfil, se houver. */
export function usePerfil(tipo: TipoPerfil): string | undefined {
  const bruto = useSyncExternalStore(
    (cb) => {
      ouvintesPerfil.add(cb);
      return () => ouvintesPerfil.delete(cb);
    },
    lerPerfis,
    () => "{}",
  );
  return (JSON.parse(bruto) as Partial<Record<TipoPerfil, string>>)[tipo];
}
