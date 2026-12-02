create table coberturas_personal (
  id uuid primary key default gen_random_uuid(),
  academia_id uuid not null references academias(id) on delete cascade,
  personal_id uuid not null references equipe(id) on delete restrict,
  substituto_id uuid not null references equipe(id) on delete restrict,
  dia date not null,
  inicio time not null,
  fim time not null,
  status text not null default 'confirmada' check (status in ('confirmada', 'cancelada')),
  criada_em timestamptz not null default now(),
  check (personal_id <> substituto_id),
  check (fim > inicio),
  unique (id, academia_id)
);

create table coberturas_personal_alunos (
  academia_id uuid not null references academias(id) on delete cascade,
  cobertura_id uuid not null,
  aluno_id uuid not null references alunos(id) on delete cascade,
  primary key (cobertura_id, aluno_id),
  foreign key (cobertura_id, academia_id) references coberturas_personal(id, academia_id) on delete cascade
);

alter table agendamentos add constraint agendamentos_id_academia_aluno_key unique (id, academia_id, aluno_id);

create table coberturas_personal_agendamentos (
  academia_id uuid not null references academias(id) on delete cascade,
  cobertura_id uuid not null,
  agendamento_id uuid not null,
  aluno_id uuid not null,
  primary key (cobertura_id, agendamento_id),
  foreign key (cobertura_id, academia_id) references coberturas_personal(id, academia_id) on delete cascade,
  foreign key (agendamento_id, academia_id, aluno_id) references agendamentos(id, academia_id, aluno_id) on delete cascade
);

create index on coberturas_personal (academia_id, dia, status);
create index on coberturas_personal_alunos (aluno_id, cobertura_id);
create index on coberturas_personal_agendamentos (aluno_id, cobertura_id);

alter table coberturas_personal enable row level security;
alter table coberturas_personal_alunos enable row level security;
alter table coberturas_personal_agendamentos enable row level security;

create policy equipe_gerencia_coberturas on coberturas_personal
  for all using (academia_id in (select minhas_academias()))
  with check (
    academia_id in (select minhas_academias())
    and personal_id in (select id from equipe where academia_id = coberturas_personal.academia_id and papel = 'personal')
    and substituto_id in (select id from equipe where academia_id = coberturas_personal.academia_id and papel = 'personal')
  );

create policy aluno_ve_cobertura_propria on coberturas_personal
  for select using (
    exists (
      select 1 from coberturas_personal_alunos ca
      where ca.cobertura_id = coberturas_personal.id and ca.aluno_id = meu_aluno_id()
    )
  );

create policy equipe_gerencia_alunos_cobertura on coberturas_personal_alunos
  for all using (academia_id in (select minhas_academias()))
  with check (
    academia_id in (select minhas_academias())
    and aluno_id in (select id from alunos where academia_id = coberturas_personal_alunos.academia_id)
  );

create policy aluno_ve_vinculo_cobertura_propria on coberturas_personal_alunos
  for select using (aluno_id = meu_aluno_id());

create policy equipe_gerencia_agendamentos_cobertura on coberturas_personal_agendamentos
  for all using (academia_id in (select minhas_academias()))
  with check (academia_id in (select minhas_academias()));

create policy aluno_ve_agendamento_cobertura_proprio on coberturas_personal_agendamentos
  for select using (aluno_id = meu_aluno_id());
