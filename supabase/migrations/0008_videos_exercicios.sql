-- Biblioteca compartilhada de vídeos curtos de execução de exercícios.
create table public.videos_exercicios (
  exercicio text primary key,
  caminho_arquivo text not null unique,
  tipo_mime text not null check (tipo_mime in ('video/mp4', 'video/webm')),
  tamanho_bytes integer not null check (tamanho_bytes between 1 and 10485760),
  duracao_segundos numeric(4,2) not null check (duracao_segundos between 5 and 15),
  atualizado_em timestamptz not null default now(),
  atualizado_por uuid references auth.users(id) on delete set null
);

alter table public.videos_exercicios enable row level security;
grant select on public.videos_exercicios to anon, authenticated;
grant insert, update, delete on public.videos_exercicios to authenticated;

drop policy if exists publico_ve_videos_exercicios on public.videos_exercicios;
create policy publico_ve_videos_exercicios on public.videos_exercicios
  for select to anon, authenticated using (true);

drop policy if exists admin_gerencia_videos_exercicios on public.videos_exercicios;
create policy admin_gerencia_videos_exercicios on public.videos_exercicios
  for all to authenticated
  using (public.usuario_e_admin_plataforma())
  with check (public.usuario_e_admin_plataforma());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'videos-exercicios',
  'videos-exercicios',
  true,
  10485760,
  array['video/mp4', 'video/webm']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists admin_envia_videos_exercicios on storage.objects;
create policy admin_envia_videos_exercicios on storage.objects
  for insert to authenticated
  with check (bucket_id = 'videos-exercicios' and public.usuario_e_admin_plataforma());

drop policy if exists admin_remove_videos_exercicios on storage.objects;
create policy admin_remove_videos_exercicios on storage.objects
  for delete to authenticated
  using (bucket_id = 'videos-exercicios' and public.usuario_e_admin_plataforma());
