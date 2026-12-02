import { createBrowserClient } from "@supabase/ssr";

type ConfiguracaoSupabase = { url: string; chaveAnonima: string };

function configuracaoSupabase(): ConfiguracaoSupabase | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const chaveAnonima = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !chaveAnonima || /SEU-PROJETO|sua-chave-anon/i.test(`${url} ${chaveAnonima}`)) return null;
  return { url, chaveAnonima };
}

export function supabaseConfigurado(): boolean {
  return configuracaoSupabase() !== null;
}

/** Cliente Supabase para componentes que rodam no navegador. */
export function criarClienteNavegador() {
  const config = configuracaoSupabase();
  if (!config) throw new Error("Configure NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY.");
  return createBrowserClient(config.url, config.chaveAnonima);
}
