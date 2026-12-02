"use client";

/**
 * Registro de erros do app na tabela erros_app (só o admin da plataforma lê).
 * Manda apenas a mensagem técnica, a página e o navegador: nunca dados de alunos.
 */
import { criarClienteNavegador, supabaseConfigurado } from "./supabase/client";

const enviados = new Set<string>();
let total = 0;
let instalado = false;

const cortar = (t: unknown, n: number) => String(t ?? "").slice(0, n);

export async function registrarErro(mensagem: string, detalhe?: string) {
  if (!supabaseConfigurado() || typeof window === "undefined") return;
  const chave = mensagem.slice(0, 200);
  if (enviados.has(chave) || total >= 20) return;
  enviados.add(chave);
  total += 1;
  try {
    const supabase = criarClienteNavegador();
    const { data } = await supabase.auth.getSession();
    if (!data.session) return; // só quem está logado registra
    await supabase.from("erros_app").insert({
      pagina: cortar(window.location.pathname, 300),
      mensagem: cortar(mensagem, 1000),
      detalhe: detalhe ? cortar(detalhe, 4000) : null,
      navegador: cortar(navigator.userAgent, 300),
    });
  } catch {
    /* se nem isso funcionar, não há o que fazer */
  }
}

/** Liga a captura de erros não tratados (uma vez por página). */
export function instalarMonitoramento() {
  if (instalado || typeof window === "undefined") return;
  instalado = true;
  window.addEventListener("error", (e) => {
    void registrarErro(e.message || "Erro sem mensagem", e.error instanceof Error ? e.error.stack : `${e.filename}:${e.lineno}`);
  });
  window.addEventListener("unhandledrejection", (e) => {
    const r = e.reason;
    void registrarErro(r instanceof Error ? r.message : cortar(r, 500) || "Promessa rejeitada", r instanceof Error ? r.stack : undefined);
  });
}
