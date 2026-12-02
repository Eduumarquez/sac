import { EXERCICIOS } from "./exercicios";

export const VIDEO_EXERCICIO_BUCKET = "videos-exercicios";
export const VIDEO_EXERCICIO_MAX_BYTES = 10 * 1024 * 1024;
export const VIDEO_EXERCICIO_MIN_SEGUNDOS = 5;
export const VIDEO_EXERCICIO_MAX_SEGUNDOS = 15;
export const VIDEO_EXERCICIO_MIMES = ["video/mp4", "video/webm"] as const;

export type VideoExercicio = {
  exercicio: string;
  caminho_arquivo: string;
  tipo_mime: string;
  tamanho_bytes: number;
  duracao_segundos: number;
  atualizado_em: string;
};

export function exerciciosSemVideo(videos: readonly Pick<VideoExercicio, "exercicio">[]) {
  const cadastrados = new Set(videos.map((video) => video.exercicio));
  return Object.entries(EXERCICIOS)
    .filter(([nome]) => !cadastrados.has(nome))
    .map(([nome, info]) => ({ nome, grupo: info.grupo }));
}

function campoCsv(valor: string): string {
  return `"${valor.replaceAll('"', '""')}"`;
}

export function csvExerciciosSemVideo(videos: readonly Pick<VideoExercicio, "exercicio">[]): string {
  const pendentes = exerciciosSemVideo(videos);
  return [
    ["Exercício", "Grupo muscular"].map(campoCsv).join(","),
    ...pendentes.map(({ nome, grupo }) => [nome, grupo].map(campoCsv).join(",")),
  ].join("\r\n");
}
