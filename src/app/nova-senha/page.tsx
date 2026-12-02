"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, KeyRound } from "lucide-react";
import { definirNovaSenha } from "@/lib/supabase/auth";
import { criarClienteNavegador, supabaseConfigurado } from "@/lib/supabase/client";
import { Botao, Campo, Carregando, estiloInput } from "@/components/ui";

export default function NovaSenha() {
  const [pronto, setPronto] = useState<boolean | null>(null);
  const [senha, setSenha] = useState("");
  const [repetir, setRepetir] = useState("");
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [feito, setFeito] = useState(false);

  // O link do e-mail traz um código na URL; o Supabase troca por uma sessão ao carregar.
  useEffect(() => {
    if (!supabaseConfigurado()) { setPronto(false); return; }
    const supabase = criarClienteNavegador();
    let ativo = true;
    const { data: ouvinte } = supabase.auth.onAuthStateChange((evento, sessao) => {
      if (ativo && (evento === "PASSWORD_RECOVERY" || sessao)) setPronto(true);
    });
    // getSession espera o cliente terminar de ler o código do link.
    supabase.auth.getSession()
      .then(({ data }) => { if (ativo) setPronto(Boolean(data.session)); })
      .catch(() => { if (ativo) setPronto(false); });
    return () => { ativo = false; ouvinte.subscription.unsubscribe(); };
  }, []);

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    if (senha.length < 8) return setErro("A senha precisa ter pelo menos 8 caracteres.");
    if (senha !== repetir) return setErro("As duas senhas não são iguais.");
    setSalvando(true);
    try {
      const r = await definirNovaSenha(senha);
      if ("erro" in r) setErro(r.erro);
      else setFeito(true);
    } catch {
      setErro("Não foi possível conectar. Verifique a internet e tente novamente.");
    } finally {
      setSalvando(false);
    }
  }

  if (pronto === null) return <Carregando />;

  if (feito) {
    return (
      <main className="mx-auto max-w-md px-4 py-12 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700"><CheckCircle2 size={28} /></span>
        <h1 className="mt-4 text-2xl font-bold tracking-tight">Senha alterada</h1>
        <p className="mt-2 text-zinc-600">Agora é só entrar com a senha nova.</p>
        <Link href="/entrar/" className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-marca-700 px-5 font-semibold text-white hover:bg-marca-800">Entrar</Link>
      </main>
    );
  }

  if (!pronto) {
    return (
      <main className="mx-auto max-w-md px-4 py-12 text-center">
        <h1 className="text-xl font-bold">Link inválido ou expirado</h1>
        <p className="mt-2 text-zinc-600">Peça um link novo e abra-o no mesmo navegador.</p>
        <Link href="/recuperar-senha/" className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-marca-700 px-5 font-semibold text-white hover:bg-marca-800">Pedir novo link</Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-md px-4 py-8 sm:py-12">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-marca-50 text-marca-700"><KeyRound size={24} /></span>
      <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">Criar senha nova</h1>
      <form onSubmit={salvar} noValidate className="mt-6 space-y-3 rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-sm">
        <Campo rotulo="Senha nova" dica="Pelo menos 8 caracteres."><input type="password" autoComplete="new-password" className={estiloInput} value={senha} onChange={(e) => { setSenha(e.target.value); setErro(""); }} /></Campo>
        <Campo rotulo="Repita a senha"><input type="password" autoComplete="new-password" className={estiloInput} value={repetir} onChange={(e) => { setRepetir(e.target.value); setErro(""); }} /></Campo>
        {erro && <p role="alert" className="text-sm text-red-700">{erro}</p>}
        <Botao type="submit" className="w-full" disabled={salvando}>{salvando ? "Salvando..." : "Salvar senha"}</Botao>
      </form>
    </main>
  );
}
