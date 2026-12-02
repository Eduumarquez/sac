"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Download, Search, Trash2, Upload, Video } from "lucide-react";
import { Botao, CabecalhoPagina, Carregando, Cartao, estiloInput } from "@/components/ui";
import { criarClienteNavegador } from "@/lib/supabase/client";
import {
  csvExerciciosSemVideo,
  exerciciosSemVideo,
  VIDEO_EXERCICIO_BUCKET,
  VIDEO_EXERCICIO_MAX_BYTES,
  VIDEO_EXERCICIO_MAX_SEGUNDOS,
  VIDEO_EXERCICIO_MIN_SEGUNDOS,
  VIDEO_EXERCICIO_MIMES,
  type VideoExercicio,
} from "@/lib/exercicio-videos";
import { useSessao } from "@/lib/sessao";

type VideoSelecionado = { arquivo: File; duracao: number };

function medirDuracao(arquivo: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(arquivo);
    const elemento = document.createElement("video");
    elemento.preload = "metadata";
    elemento.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      resolve(elemento.duration);
    };
    elemento.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Não foi possível ler a duração do vídeo."));
    };
    elemento.src = url;
  });
}

function nomeArquivo(nome: string, tipo: string): string {
  const extensao = tipo === "video/webm" ? "webm" : "mp4";
  const slug = nome.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `${slug}/${crypto.randomUUID()}.${extensao}`;
}

export default function VideosExerciciosAdmin() {
  const sessao = useSessao();
  const [videos, setVideos] = useState<VideoExercicio[]>([]);
  const [selecionados, setSelecionados] = useState<Record<string, VideoSelecionado>>({});
  const [busca, setBusca] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [ocupado, setOcupado] = useState("");

  async function carregarVideos(): Promise<VideoExercicio[]> {
    const supabase = criarClienteNavegador();
    const { data, error } = await supabase
      .from("videos_exercicios")
      .select("exercicio,caminho_arquivo,tipo_mime,tamanho_bytes,duracao_segundos,atualizado_em")
      .order("exercicio");
    if (error) throw error;
    return (data ?? []) as VideoExercicio[];
  }

  useEffect(() => {
    let ativo = true;
    async function carregar() {
      try {
        const supabase = criarClienteNavegador();
        const { data: { user }, error: erroAuth } = await supabase.auth.getUser();
        if (erroAuth) throw erroAuth;
        if (user?.app_metadata?.role !== "platform_admin") {
          throw new Error("Somente administradores da plataforma podem gerenciar vídeos.");
        }
        const lista = await carregarVideos();
        if (ativo) setVideos(lista);
      } catch (falha) {
        if (ativo) setErro(falha instanceof Error ? falha.message : "Não foi possível carregar a biblioteca de vídeos.");
      } finally {
        if (ativo) setCarregando(false);
      }
    }
    void carregar();
    return () => { ativo = false; };
  }, []);

  const pendentes = useMemo(() => exerciciosSemVideo(videos), [videos]);
  const pendentesFiltrados = pendentes.filter((item) => `${item.nome} ${item.grupo}`.toLocaleLowerCase("pt-BR").includes(busca.toLocaleLowerCase("pt-BR")));
  const cadastradosFiltrados = videos.filter((video) => video.exercicio.toLocaleLowerCase("pt-BR").includes(busca.toLocaleLowerCase("pt-BR")));

  async function selecionarArquivo(exercicio: string, arquivo?: File) {
    if (!arquivo) return;
    setErro("");
    setSelecionados((atual) => {
      const copia = { ...atual };
      delete copia[exercicio];
      return copia;
    });
    if (!(VIDEO_EXERCICIO_MIMES as readonly string[]).includes(arquivo.type)) {
      setErro("Envie um arquivo MP4 ou WebM.");
      return;
    }
    if (arquivo.size > VIDEO_EXERCICIO_MAX_BYTES) {
      setErro("O vídeo deve ter no máximo 10 MB.");
      return;
    }
    try {
      const duracao = await medirDuracao(arquivo);
      if (!Number.isFinite(duracao) || duracao < VIDEO_EXERCICIO_MIN_SEGUNDOS || duracao > VIDEO_EXERCICIO_MAX_SEGUNDOS) {
        throw new Error("A duração do vídeo precisa ser de 5 a 15 segundos.");
      }
      setSelecionados((atual) => ({ ...atual, [exercicio]: { arquivo, duracao } }));
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Não foi possível validar o vídeo.");
    }
  }

  async function enviar(exercicio: string) {
    const selecionado = selecionados[exercicio];
    if (!selecionado) return;
    const chave = `enviar:${exercicio}`;
    setOcupado(chave);
    setErro("");
    const anterior = videos.find((video) => video.exercicio === exercicio);
    const caminho = nomeArquivo(exercicio, selecionado.arquivo.type);
    try {
      const supabase = criarClienteNavegador();
      const { data: { user }, error: erroAuth } = await supabase.auth.getUser();
      if (erroAuth || user?.app_metadata?.role !== "platform_admin") {
        throw new Error("Sua sessão de administrador não está válida. Entre novamente.");
      }

      const { error: erroUpload } = await supabase.storage
        .from(VIDEO_EXERCICIO_BUCKET)
        .upload(caminho, selecionado.arquivo, { contentType: selecionado.arquivo.type, cacheControl: "31536000" });
      if (erroUpload) throw erroUpload;

      const { error: erroSalvar } = await supabase.from("videos_exercicios").upsert({
        exercicio,
        caminho_arquivo: caminho,
        tipo_mime: selecionado.arquivo.type,
        tamanho_bytes: selecionado.arquivo.size,
        duracao_segundos: Math.round(selecionado.duracao * 100) / 100,
        atualizado_em: new Date().toISOString(),
        atualizado_por: user.id,
      }, { onConflict: "exercicio" });
      if (erroSalvar) {
        const { error: erroLimpeza } = await supabase.storage.from(VIDEO_EXERCICIO_BUCKET).remove([caminho]);
        if (erroLimpeza) {
          throw new Error("O vídeo foi enviado, mas não foi possível salvar os dados nem remover o arquivo enviado.");
        }
        throw erroSalvar;
      }

      if (anterior) {
        const { error: erroRemoverAntigo } = await supabase.storage.from(VIDEO_EXERCICIO_BUCKET).remove([anterior.caminho_arquivo]);
        if (erroRemoverAntigo) setErro("Vídeo atualizado, mas o arquivo antigo não pôde ser removido do armazenamento.");
      }
      setSelecionados((atual) => {
        const copia = { ...atual };
        delete copia[exercicio];
        return copia;
      });
      setVideos(await carregarVideos());
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Não foi possível enviar o vídeo.");
    } finally {
      setOcupado("");
    }
  }

  async function remover(video: VideoExercicio) {
    setOcupado(`remover:${video.exercicio}`);
    setErro("");
    try {
      const supabase = criarClienteNavegador();
      const { error: erroLinha } = await supabase.from("videos_exercicios").delete().eq("exercicio", video.exercicio);
      if (erroLinha) throw erroLinha;
      const { error: erroArquivo } = await supabase.storage.from(VIDEO_EXERCICIO_BUCKET).remove([video.caminho_arquivo]);
      setVideos((atual) => atual.filter((item) => item.exercicio !== video.exercicio));
      if (erroArquivo) setErro("O vídeo foi removido da biblioteca, mas o arquivo antigo não pôde ser apagado do armazenamento.");
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Não foi possível remover o vídeo.");
    } finally {
      setOcupado("");
    }
  }

  function baixarRelatorio() {
    const arquivo = new Blob(["\uFEFF", csvExerciciosSemVideo(videos)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(arquivo);
    const link = document.createElement("a");
    link.href = url;
    link.download = "exercicios-sem-video.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  if (sessao?.papel !== "admin") {
    return <main className="w-full px-4 py-8 sm:px-6 lg:px-10"><p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">Área restrita à administração da plataforma.</p></main>;
  }
  if (carregando) return <Carregando />;

  return (
    <main className="w-full px-4 py-8 sm:px-6 lg:px-10">
      <Link href="/admin/" className="mb-4 inline-flex min-h-10 items-center gap-2 text-sm font-medium text-marca-700 hover:underline">
        <ArrowLeft size={16} /> Administração da plataforma
      </Link>
      <CabecalhoPagina
        titulo="Vídeos dos exercícios"
        subtitulo="Envie vídeos curtos, silenciosos e em loop para a biblioteca usada pelos alunos."
      />
      {erro && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{erro}</p>}

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input className={`${estiloInput} pl-9`} aria-label="Buscar exercício" placeholder="Buscar exercício ou grupo muscular" value={busca} onChange={(evento) => setBusca(evento.target.value)} />
        </label>
        <Botao variante="secundario" disabled={!pendentes.length} onClick={baixarRelatorio} icone={<Download size={16} />}>
          Baixar lista pendente ({pendentes.length})
        </Botao>
      </div>
      <p className="mb-5 text-sm text-zinc-600">
        {videos.length} de {videos.length + pendentes.length} exercícios com vídeo. Formatos MP4/WebM, até 10 MB e de 5 a 15 segundos.
      </p>

      <div className="grid gap-5 lg:grid-cols-2">
        <Cartao titulo="Aguardando vídeo" icone={<Video size={18} />}>
          {!pendentesFiltrados.length ? <p className="text-sm text-zinc-500">Nenhum exercício pendente para esta busca.</p> : (
            <ul className="divide-y divide-zinc-100">
              {pendentesFiltrados.map(({ nome, grupo }) => (
                <li key={nome} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-zinc-900">{nome}</p>
                    <p className="text-xs text-zinc-500">{grupo}</p>
                  </div>
                  <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-zinc-200 px-3 text-sm font-medium hover:bg-zinc-50">
                    <Upload size={15} /> Escolher vídeo
                    <input type="file" accept={VIDEO_EXERCICIO_MIMES.join(",")} className="sr-only" aria-label={`Escolher vídeo para ${nome}`} onChange={(evento) => void selecionarArquivo(nome, evento.currentTarget.files?.[0])} />
                  </label>
                  {selecionados[nome] && (
                    <div className="flex w-full items-center justify-between gap-2 rounded-lg bg-zinc-50 p-2 text-xs">
                      <span className="truncate">{selecionados[nome].arquivo.name} · {selecionados[nome].duracao.toFixed(1)} s</span>
                      <Botao tamanho="sm" disabled={ocupado === `enviar:${nome}`} onClick={() => void enviar(nome)}>
                        {ocupado === `enviar:${nome}` ? "Enviando…" : "Enviar"}
                      </Botao>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Cartao>

        <Cartao titulo="Vídeos cadastrados" icone={<Video size={18} />}>
          {!cadastradosFiltrados.length ? <p className="text-sm text-zinc-500">Nenhum vídeo cadastrado para esta busca.</p> : (
            <ul className="divide-y divide-zinc-100">
              {cadastradosFiltrados.map((video) => (
                <li key={video.exercicio} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-zinc-900">{video.exercicio}</p>
                    <p className="text-xs text-zinc-500">{video.duracao_segundos} s · {(video.tamanho_bytes / 1024 / 1024).toFixed(1)} MB</p>
                  </div>
                  <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-zinc-200 px-3 text-sm font-medium hover:bg-zinc-50">
                    <Upload size={15} /> Substituir
                    <input type="file" accept={VIDEO_EXERCICIO_MIMES.join(",")} className="sr-only" aria-label={`Substituir vídeo de ${video.exercicio}`} onChange={(evento) => void selecionarArquivo(video.exercicio, evento.currentTarget.files?.[0])} />
                  </label>
                  <button type="button" disabled={ocupado === `remover:${video.exercicio}`} onClick={() => void remover(video)} aria-label={`Remover vídeo de ${video.exercicio}`} className="flex h-10 w-10 items-center justify-center rounded-xl text-zinc-500 hover:bg-red-50 hover:text-red-700">
                    <Trash2 size={16} />
                  </button>
                  {selecionados[video.exercicio] && (
                    <div className="flex w-full items-center justify-between gap-2 rounded-lg bg-zinc-50 p-2 text-xs">
                      <span className="truncate">{selecionados[video.exercicio].arquivo.name} · {selecionados[video.exercicio].duracao.toFixed(1)} s</span>
                      <Botao tamanho="sm" disabled={ocupado === `enviar:${video.exercicio}`} onClick={() => void enviar(video.exercicio)}>
                        {ocupado === `enviar:${video.exercicio}` ? "Enviando…" : "Enviar"}
                      </Botao>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Cartao>
      </div>
    </main>
  );
}
