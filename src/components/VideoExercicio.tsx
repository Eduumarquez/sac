"use client";

import { useEffect, useRef, useState } from "react";
import { Maximize, Gauge, Pause, Play } from "lucide-react";
import { criarClienteNavegador } from "@/lib/supabase/client";
import { buscarVideoEmCache, guardarVideoEmCache } from "@/lib/cache-video-exercicio";
import { VIDEO_EXERCICIO_BUCKET } from "@/lib/exercicio-videos";

export function VideoExercicio({ nome }: { nome: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [url, setUrl] = useState("");
  const [erro, setErro] = useState("");
  const [cache, setCache] = useState("");
  const [lento, setLento] = useState(false);
  const [reproduzindo, setReproduzindo] = useState(true);
  const [telaCheiaAtiva, setTelaCheiaAtiva] = useState(false);

  useEffect(() => {
    const atualizarTelaCheia = () => setTelaCheiaAtiva(document.fullscreenElement === containerRef.current);
    document.addEventListener("fullscreenchange", atualizarTelaCheia);
    return () => document.removeEventListener("fullscreenchange", atualizarTelaCheia);
  }, []);

  useEffect(() => {
    let ativo = true;
    let urlTemporaria: string | null = null;
    setUrl("");
    setErro("");
    setCache("");
    setLento(false);
    setReproduzindo(true);

    async function carregar() {
      try {
        const supabase = criarClienteNavegador();
        const { data, error } = await supabase
          .from("videos_exercicios")
          .select("caminho_arquivo")
          .eq("exercicio", nome)
          .maybeSingle();
        if (error) throw error;
        if (!data) {
          if (ativo) setErro("O vídeo deste exercício ainda não foi cadastrado.");
          return;
        }

        const remoto = supabase.storage.from(VIDEO_EXERCICIO_BUCKET).getPublicUrl(data.caminho_arquivo).data.publicUrl;
        let emCache: string | null = null;
        try {
          emCache = await buscarVideoEmCache(remoto);
        } catch {
          if (ativo) setCache("Não foi possível consultar o cache deste dispositivo.");
        }
        if (!ativo) {
          if (emCache) URL.revokeObjectURL(emCache);
          return;
        }
        if (emCache) {
          urlTemporaria = emCache;
          setUrl(emCache);
          setCache("Disponível em cache neste dispositivo.");
          return;
        }

        setUrl(remoto);
        setCache((atual) => atual || "Preparando uma cópia em cache para conexões fracas.");
        void guardarVideoEmCache(remoto).then(async (salvo) => {
          if (!ativo) return;
          if (!salvo) {
            setCache("O vídeo está disponível online, mas não pôde ser salvo em cache.");
            return;
          }
          try {
            const local = await buscarVideoEmCache(remoto);
            if (!ativo) {
              if (local) URL.revokeObjectURL(local);
              return;
            }
            if (local) {
              urlTemporaria = local;
              setUrl(local);
            }
            setCache("Vídeo salvo e reproduzido em cache neste dispositivo.");
          } catch {
            setCache("Vídeo salvo em cache, mas não foi possível usá-lo nesta reprodução.");
          }
        }).catch(() => {
          if (ativo) setCache("O vídeo está disponível online, mas não pôde ser salvo em cache.");
        });
      } catch {
        if (ativo) setErro("Não foi possível carregar o vídeo. Verifique a conexão e tente novamente.");
      }
    }

    void carregar();
    return () => {
      ativo = false;
      if (urlTemporaria) URL.revokeObjectURL(urlTemporaria);
    };
  }, [nome]);

  async function telaCheia() {
    const container = containerRef.current;
    if (!container) return;
    try {
      if (document.fullscreenElement === container) await document.exitFullscreen();
      else await container.requestFullscreen();
    } catch {
      setErro("Não foi possível alternar a tela cheia neste dispositivo.");
    }
  }

  function alternarVelocidade() {
    const proximo = !lento;
    setLento(proximo);
    if (videoRef.current) videoRef.current.playbackRate = proximo ? 0.5 : 1;
  }

  function alternarReproducao() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      void video.play().catch(() => setErro("Não foi possível iniciar a reprodução do vídeo."));
    } else {
      video.pause();
    }
  }

  return (
    <div ref={containerRef} className="space-y-2 bg-zinc-50">
      {url ? (
        <>
          <video
            ref={videoRef}
            src={url}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            aria-label={`Execução de ${nome}`}
            onPlay={() => setReproduzindo(true)}
            onPause={() => setReproduzindo(false)}
            onError={() => setErro("Não foi possível reproduzir este vídeo. Tente novamente com uma conexão melhor.")}
            className="aspect-video w-full rounded-xl bg-black"
          />
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={alternarReproducao} aria-label={reproduzindo ? "Pausar vídeo" : "Reproduzir vídeo"} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 text-sm font-medium hover:bg-zinc-50">
              {reproduzindo ? <Pause size={16} /> : <Play size={16} />} {reproduzindo ? "Pausar" : "Reproduzir"}
            </button>
            <button type="button" onClick={() => void telaCheia()} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 text-sm font-medium hover:bg-zinc-50">
              <Maximize size={16} /> {telaCheiaAtiva ? "Sair da tela cheia" : "Tela cheia"}
            </button>
            <button type="button" onClick={alternarVelocidade} aria-pressed={lento} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 text-sm font-medium hover:bg-zinc-50">
              <Gauge size={16} /> {lento ? "Velocidade normal" : "Câmera lenta"}
            </button>
            {cache && <span className="text-xs text-zinc-500">{cache}</span>}
          </div>
        </>
      ) : (
        <p role="status" className="rounded-lg bg-zinc-100 p-3 text-sm text-zinc-600">
          {erro || "Carregando vídeo…"}
        </p>
      )}
      {erro && url && <p role="alert" className="text-sm text-red-700">{erro}</p>}
    </div>
  );
}
