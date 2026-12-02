-- Perfis Supabase Auth podem ter mais de uma função na mesma academia.
-- Version 0005 follows main's existing 0004 coverage migration.

alter type papel_equipe add value if not exists 'fisioterapeuta';

alter table equipe
  add column if not exists papeis papel_equipe[] not null default '{}';

update equipe
set papeis = array[papel]
where cardinality(papeis) = 0;

-- Alunos também podem consultar o nome da academia para escolher o perfil.
drop policy if exists aluno_ve_academia on academias;
create policy aluno_ve_academia on academias
  for select using (
    exists (
      select 1
      from alunos
      where alunos.academia_id = academias.id
        and alunos.usuario_id = auth.uid()
    )
  );
