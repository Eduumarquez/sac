"use client";

import { useState } from "react";
import Link from "next/link";
import { MailCheck, UserPlus } from "lucide-react";
import { cadastrarComSupabase } from "@/lib/supabase/auth";
import { supabaseConfigurado } from "@/lib/supabase/client";
import { emailValido } from "@/lib/mascaras";
import { Botao, Campo, estiloInput } from "@/components/ui";

export default function Cadastro() {
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const ativo = supabaseConfigurado();

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    if (nome.trim().length < 2) return setErro("Informe seu nome.");
    if (!emailValido(email)) return setErro("Informe um e-mail válido.");
    if (senha.length < 8) return setErro("A senha precisa ter pelo menos 8 caracteres.");
    setEnviando(true);
    try {
      const resultado = await cadastrarComSupabase(nome, email, senha);
      if ("erro" in resultado) setErro(resultado.erro);
      else setEnviado(true);
    } catch {
      setErro("Não foi possível conectar. Verifique a internet e tente novamente.");
    } finally {
      setEnviando(false);
    }
  }

  if (enviado) {
    return (
      <main className="mx-auto max-w-md px-4 py-12 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-marca-50 text-marca-700"><MailCheck size={28} /></span>
        <h1 className="mt-4 text-2xl font-bold tracking-tight">Confira seu e-mail</h1>
        <p className="mt-2 text-zinc-600">Enviamos um link para <strong>{email.trim().toLowerCase()}</strong>. Toque nele para confirmar a conta e depois entre com sua senha.</p>
        <p className="mt-4 text-sm text-zinc-500">Não chegou? Veja a caixa de spam. Se você já tinha conta com este e-mail, é só entrar.</p>
        <Link href="/entrar/" className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-marca-700 px-5 font-semibold text-white hover:bg-marca-800">Ir para entrar</Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-md px-4 py-8 sm:py-12">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Criar conta</h1>
      <p className="mt-1 text-zinc-600">Use o mesmo e-mail que você deu na matrícula da academia. Assim o app já abre com os seus dados.</p>
      <form onSubmit={enviar} noValidate className="mt-6 space-y-3 rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-sm">
        <Campo rotulo="Seu nome"><input autoComplete="name" className={estiloInput} value={nome} onChange={(e) => { setNome(e.target.value); setErro(""); }} /></Campo>
        <Campo rotulo="E-mail"><input type="email" autoComplete="email" className={estiloInput} value={email} onChange={(e) => { setEmail(e.target.value); setErro(""); }} placeholder="voce@exemplo.com" /></Campo>
        <Campo rotulo="Senha" dica="Pelo menos 8 caracteres."><input type="password" autoComplete="new-password" className={estiloInput} value={senha} onChange={(e) => { setSenha(e.target.value); setErro(""); }} /></Campo>
        {erro && <p role="alert" className="text-sm text-red-700">{erro}</p>}
        {!ativo && <p role="status" className="text-sm text-amber-800">O cadastro ainda não está disponível neste site.</p>}
        <Botao type="submit" className="w-full" disabled={enviando || !ativo} icone={<UserPlus size={18} />}>{enviando ? "Criando..." : "Criar conta"}</Botao>
      </form>
      <p className="mt-4 text-center text-sm text-zinc-600">Já tem conta? <Link href="/entrar/" className="font-semibold text-marca-700 hover:underline">Entrar</Link></p>
      <p className="mt-6 rounded-xl bg-zinc-100 px-4 py-3 text-xs leading-relaxed text-zinc-600">
        <strong>Aluno:</strong> seu acesso é liberado quando a academia faz sua matrícula com este e-mail.
        {" "}<strong>Equipe:</strong> o dono da academia convida você pelo e-mail.
        {" "}<strong>Dono:</strong> depois de entrar, você cria o espaço da sua academia.
      </p>
    </main>
  );
}
