"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2 } from "lucide-react";
import { criarAcademia } from "@/lib/supabase/auth";
import { criarClienteNavegador, supabaseConfigurado } from "@/lib/supabase/client";
import { entrar, inicioDo } from "@/lib/sessao";
import { Botao, Campo, Carregando, estiloInput } from "@/components/ui";

export default function CriarAcademia() {
  const router = useRouter();
  const [logado, setLogado] = useState<boolean | null>(null);
  const [nome, setNome] = useState("");
  const [responsavel, setResponsavel] = useState("");
  const [cnpj, setCnpj] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (!supabaseConfigurado()) { setLogado(false); return; }
    let ativo = true;
    criarClienteNavegador().auth.getUser().then(({ data }) => {
      if (!ativo) return;
      setLogado(Boolean(data.user));
      const nomeConta = data.user?.user_metadata?.full_name;
      if (typeof nomeConta === "string") setResponsavel((atual) => atual || nomeConta);
    }).catch(() => { if (ativo) setLogado(false); });
    return () => { ativo = false; };
  }, []);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    if (nome.trim().length < 2) return setErro("Informe o nome da academia.");
    if (responsavel.trim().length < 2) return setErro("Informe o seu nome.");
    setEnviando(true);
    try {
      const resultado = await criarAcademia(nome, responsavel, cnpj.trim());
      if ("erro" in resultado) { setErro(resultado.erro); return; }
      entrar(resultado.sessao);
      router.push(inicioDo(resultado.sessao));
    } catch {
      setErro("Não foi possível conectar. Verifique a internet e tente novamente.");
    } finally {
      setEnviando(false);
    }
  }

  if (logado === null) return <Carregando />;
  if (!logado) {
    return (
      <main className="mx-auto max-w-md px-4 py-12 text-center">
        <h1 className="text-xl font-bold">Entre para criar sua academia</h1>
        <p className="mt-2 text-zinc-600">Crie sua conta, confirme o e-mail e entre. Depois você volta aqui.</p>
        <div className="mt-6 flex justify-center gap-2">
          <Link href="/entrar/" className="inline-flex min-h-11 items-center rounded-xl bg-marca-700 px-5 font-semibold text-white hover:bg-marca-800">Entrar</Link>
          <Link href="/cadastro/" className="inline-flex min-h-11 items-center rounded-xl border border-zinc-300 bg-white px-5 font-semibold text-zinc-800 hover:bg-zinc-50">Criar conta</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-md px-4 py-8 sm:py-12">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-marca-50 text-marca-700"><Building2 size={24} /></span>
      <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">Criar minha academia</h1>
      <p className="mt-1 text-zinc-600">Você vira o dono deste espaço: convida a equipe, matricula os alunos e acompanha os números.</p>
      <form onSubmit={enviar} noValidate className="mt-6 space-y-3 rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-sm">
        <Campo rotulo="Nome da academia"><input className={estiloInput} value={nome} onChange={(e) => { setNome(e.target.value); setErro(""); }} /></Campo>
        <Campo rotulo="Seu nome"><input autoComplete="name" className={estiloInput} value={responsavel} onChange={(e) => { setResponsavel(e.target.value); setErro(""); }} /></Campo>
        <Campo rotulo="CNPJ" dica="Opcional."><input inputMode="numeric" className={estiloInput} value={cnpj} onChange={(e) => setCnpj(e.target.value)} /></Campo>
        {erro && <p role="alert" className="text-sm text-red-700">{erro}</p>}
        <Botao type="submit" className="w-full" disabled={enviando}>{enviando ? "Criando..." : "Criar academia"}</Botao>
      </form>
    </main>
  );
}
