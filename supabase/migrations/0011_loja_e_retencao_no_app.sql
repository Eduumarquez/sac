-- 0011: loja sem checkout e retenção pelo app do aluno.
-- * Loja: o aluno faz um pedido (status "pendente") pelo app e paga na
--   recepção. Só a recepção ou o dono confirmam o pagamento.
-- * Retenção: pelo app, o aluno pode pausar (até 60 dias), trocar para um
--   plano mensal mais barato, pedir treino adaptado ou cancelar. Isso passa
--   por uma função que confere se o aluno é ele mesmo e aplica só o que foi
--   escolhido, sem dar ao aluno permissão de editar a própria ficha.

-- 1. Pedido da loja ------------------------------------------------------------
alter table public.vendas drop constraint if exists vendas_status_check;
alter table public.vendas add constraint vendas_status_check check (status in ('pendente', 'pago', 'retirado'));

drop policy if exists aluno_faz_pedido on public.vendas;
create policy aluno_faz_pedido on public.vendas
  for insert to authenticated
  with check (public.usuario_e_aluno(academia_id, aluno_id) and status = 'pendente' and origem = 'app');

drop policy if exists aluno_cancela_pedido on public.vendas;
create policy aluno_cancela_pedido on public.vendas
  for delete to authenticated
  using (public.usuario_e_aluno(academia_id, aluno_id) and status = 'pendente');

-- 2. Retenção pelo app -----------------------------------------------------------
create or replace function public.aluno_resolver_cancelamento(
  p_aluno_id uuid,
  p_motivo text,
  p_resultado text,
  p_detalhe text default null,
  p_dias integer default null,
  p_plano_id uuid default null
)
returns void
language plpgsql volatile security definer
set search_path = public, pg_temp
as $$
declare
  v_aluno public.alunos%rowtype;
  v_plano_atual public.planos%rowtype;
  v_plano_novo public.planos%rowtype;
  v_valor_mensal integer := 0;
  v_quando timestamptz;
begin
  select * into v_aluno from public.alunos a where a.id = p_aluno_id;
  if not found or not public.usuario_e_aluno(v_aluno.academia_id, v_aluno.id) then
    raise exception 'Você só pode alterar a sua própria matrícula.' using errcode = '42501';
  end if;
  if v_aluno.status = 'cancelado' then
    raise exception 'Esta matrícula já está cancelada.' using errcode = '22023';
  end if;
  if p_motivo not in ('preco', 'tempo', 'resultado', 'mudanca', 'saude', 'outro') then
    raise exception 'Motivo inválido.' using errcode = '22023';
  end if;
  if p_resultado not in ('pausou', 'trocou_plano', 'treino_curto', 'cancelou') then
    raise exception 'Opção inválida.' using errcode = '22023';
  end if;

  select * into v_plano_atual from public.planos p where p.id = v_aluno.plano_id;
  if found and v_plano_atual.agregador is null then
    v_valor_mensal := v_plano_atual.valor_centavos / greatest(v_plano_atual.periodicidade_meses, 1);
  end if;

  if p_resultado = 'pausou' then
    if p_dias is null or p_dias < 1 or p_dias > 60 then
      raise exception 'A pausa pode ser de 1 a 60 dias.' using errcode = '22023';
    end if;
    update public.alunos
       set status = 'pausado',
           pausado_ate = (timezone('America/Sao_Paulo', now())::date + p_dias)
     where id = v_aluno.id;

  elsif p_resultado = 'trocou_plano' then
    select * into v_plano_novo from public.planos p
     where p.id = p_plano_id and p.academia_id = v_aluno.academia_id
       and p.ativo and p.agregador is null and p.periodicidade_meses = 1;
    if not found or v_plano_novo.valor_centavos >= v_valor_mensal then
      raise exception 'Só é possível trocar para um plano mensal mais barato.' using errcode = '22023';
    end if;
    update public.alunos set plano_id = v_plano_novo.id where id = v_aluno.id;

  elsif p_resultado = 'cancelou' then
    update public.alunos
       set status = 'cancelado', cancelado_em = timezone('America/Sao_Paulo', now())::date
     where id = v_aluno.id;

  else -- treino_curto: avisa a equipe e, se o motivo for resultado, marca reavaliação
    insert into public.notas_equipe (academia_id, aluno_id, autor_id, texto)
    values (v_aluno.academia_id, v_aluno.id, null,
            'Quase cancelou. Combinado: ' || coalesce(nullif(btrim(p_detalhe), ''), 'treino adaptado') || '. Por favor, priorize.');
    if p_motivo = 'resultado' and v_aluno.professor_id is not null then
      v_quando := ((timezone('America/Sao_Paulo', now())::date + 2) + time '18:00') at time zone 'America/Sao_Paulo';
      insert into public.agendamentos (academia_id, aluno_id, profissional_id, tipo, inicio)
      values (v_aluno.academia_id, v_aluno.id, v_aluno.professor_id, 'avaliacao', v_quando);
    end if;
  end if;

  insert into public.pedidos_cancelamento (academia_id, aluno_id, motivo, origem, resultado, detalhe, valor_mensal_centavos)
  values (v_aluno.academia_id, v_aluno.id, p_motivo, 'app', p_resultado, nullif(btrim(coalesce(p_detalhe, '')), ''), v_valor_mensal);
end
$$;

revoke all on function public.aluno_resolver_cancelamento(uuid, text, text, text, integer, uuid) from public, anon;
grant execute on function public.aluno_resolver_cancelamento(uuid, text, text, text, integer, uuid) to authenticated;
