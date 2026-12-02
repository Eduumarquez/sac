"use client";

import { useState } from "react";
import Link from "next/link";
import { KeyRound, MailCheck } from "lucide-react";
import { pedirRecuperacaoSenha } from "@/lib/supabase/auth";
import { emailValido } from "@/lib/mascaras";
import { Botao, Campo, estiloInput } from "@/components/ui";

export default function RecuperarSenha() {
  const [email, setEmail] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    if (!emailValido(email)) return setErro("Informe um e-mail válido.");
    setEnviando(true);
    try {
      const r = await pedirRecuperacaoSenha(email);
      if ("erro" in r) setErro(r.erro);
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
        <p className="mt-2 text-zinc-600">Se existir uma conta com <strong>{email.trim().toLowerCase()}</strong>, enviamos um link para criar uma senha nova. Ele vale por pouco tempo.</p>
        <p className="mt-4 text-sm text-zinc-500">Não chegou? Veja a caixa de spam ou peça de novo em alguns minutos.</p>
        <Link href="/entrar/" className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-marca-700 px-5 font-semibold text-white hover:bg-marca-800">Voltar para entrar</Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-md px-4 py-8 sm:py-12">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-marca-50 text-marca-700"><KeyRound size={24} /></span>
      <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">Esqueci minha senha</h1>
      <p className="mt-1 text-zinc-600">Digite o e-mail da sua conta. Vamos mandar um link para você criar uma senha nova.</p>
      <form onSubmit={enviar} noValidate className="mt-6 space-y-3 rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-sm">
        <Campo rotulo="E-mail"><input type="email" autoComplete="email" className={estiloInput} value={email} onChange={(e) => { setEmail(e.target.value); setErro(""); }} placeholder="voce@exemplo.com" /></Campo>
        {erro && <p role="alert" className="text-sm text-red-700">{erro}</p>}
        <Botao type="submit" className="w-full" disabled={enviando}>{enviando ? "Enviando..." : "Enviar link"}</Botao>
      </form>
      <p className="mt-4 text-center text-sm text-zinc-600">Lembrou? <Link href="/entrar/" className="font-semibold text-marca-700 hover:underline">Entrar</Link></p>
    </main>
  );
}
