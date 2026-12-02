-- 0015: registro de erros do app, para o admin da plataforma acompanhar.
-- Qualquer pessoa logada pode registrar um erro dela mesma (com limite por
-- hora, contra abuso); só o admin da plataforma lê. Nada de dado de saúde:
-- o app manda só a mensagem técnica, a página e o navegador.

create table if not exists public.erros_app (
  id bigint generated always as identity primary key,
  criado_em timestamptz not null default now(),
  usuario_id uuid default auth.uid(),
  pagina text not null check (length(pagina) <= 300),
  mensagem text not null check (length(mensagem) <= 1000),
  detalhe text check (length(detalhe) <= 4000),
  navegador text check (length(navegador) <= 300)
);
create index if not exists erros_app_criado_em_idx on public.erros_app (criado_em desc);
create index if not exists erros_app_usuario_idx on public.erros_app (usuario_id, criado_em desc);

alter table public.erros_app enable row level security;
revoke all on public.erros_app from anon;
grant select, insert on public.erros_app to authenticated;

drop policy if exists registra_proprio_erro on public.erros_app;
create policy registra_proprio_erro on public.erros_app
  for insert to authenticated with check (usuario_id = (select auth.uid()));

drop policy if exists admin_ve_erros on public.erros_app;
create policy admin_ve_erros on public.erros_app
  for select to authenticated using (public.usuario_e_admin_plataforma());

create or replace function public.limitar_erros_app()
returns trigger
language plpgsql security definer
set search_path = public, pg_temp
as $$
begin
  if (select count(*) from public.erros_app e
      where e.usuario_id = new.usuario_id and e.criado_em > now() - interval '1 hour') >= 30 then
    return null; -- passa do limite: descarta em silêncio
  end if;
  return new;
end
$$;
revoke all on function public.limitar_erros_app() from public, anon, authenticated;

drop trigger if exists limitar_erros_app on public.erros_app;
create trigger limitar_erros_app
  before insert on public.erros_app
  for each row execute function public.limitar_erros_app();
