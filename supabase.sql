-- =====================================================================
-- PAUTA · banco de dados no Supabase
-- Cole TUDO isto em: Supabase > SQL Editor > New query > Run.
-- Pode rodar de novo sem problema: o que já existe é mantido.
-- =====================================================================

create extension if not exists pgcrypto;

-- Áreas da vida (Trabalho, Freelas, Especialização, Mestrado...)
create table if not exists public.areas (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  nome        text not null,
  cor         text not null default '#3b6ea5',
  ordem       int  not null default 0,
  criado_em   timestamptz not null default now()
);

-- Tarefas, pendências e itens de cronograma
create table if not exists public.tarefas (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users on delete cascade,
  area_id       uuid references public.areas on delete set null,
  titulo        text not null,
  notas         text,
  status        text not null default 'A fazer',
  prioridade    text,
  prazo         date,
  hora          time,
  lembrete      timestamp,
  cronograma    text,
  entregavel    text,
  link          text,
  concluida_em  timestamptz,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- Compromissos do calendário
create table if not exists public.eventos (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users on delete cascade,
  area_id       uuid references public.areas on delete set null,
  titulo        text not null,
  inicio        timestamp not null,
  fim           timestamp,
  dia_inteiro   boolean not null default false,
  local         text,
  notas         text,
  lembrete      timestamp,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- Bibliografia (com arquivo e página do OneNote)
create table if not exists public.bibliografia (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid() references auth.users on delete cascade,
  area_id          uuid references public.areas on delete set null,
  tipo             text not null default 'livro',
  autores          text,
  titulo           text,
  subtitulo        text,
  ano              text,
  edicao           text,
  cidade           text,
  editora          text,
  organizadores    text,
  livro            text,
  periodico        text,
  volume           text,
  numero           text,
  paginas          text,
  instituicao      text,
  url              text,
  doi              text,
  referencia_livre text,
  status           text not null default 'A ler',
  tags             text,
  notas            text,
  arquivo_path     text,
  arquivo_nome     text,
  onenote_url      text,
  onenote_web_url  text,
  criado_em        timestamptz not null default now(),
  atualizado_em    timestamptz not null default now()
);

-- Editais (seleção do mestrado etc.)
create table if not exists public.editais (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users on delete cascade,
  area_id       uuid references public.areas on delete set null,
  titulo        text not null,
  situacao      text not null default 'espelho',
  orientador    text,
  subarea       text,
  vagas         text,
  categoria     text,
  criterios     text,
  links         text,
  notas         text,
  datas         jsonb not null default '[]'::jsonb,
  arquivo_path  text,
  arquivo_nome  text,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- Colunas da versão 2 na bibliografia (leitura e fichamento)
alter table public.bibliografia add column if not exists total_paginas int;
alter table public.bibliografia add column if not exists pagina_atual  int;
alter table public.bibliografia add column if not exists concluido_em  date;
alter table public.bibliografia add column if not exists fichado_em    date;

-- Metas (diárias, mensais e anuais)
create table if not exists public.metas (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users on delete cascade,
  periodo       text not null,              -- dia | mes | ano
  titulo        text not null,
  ordem         int  not null default 0,
  ativa         boolean not null default true,
  dados         jsonb not null default '{}'::jsonb,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- Itens de cada módulo: cursos, candidaturas, publicações, palavras, alimentos, hobbies...
create table if not exists public.itens (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users on delete cascade,
  tipo          text not null,
  dados         jsonb not null default '{}'::jsonb,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- Registros do dia a dia: foco, leitura, treino, peso, refeição, aula, metas marcadas...
create table if not exists public.registros (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users on delete cascade,
  tipo          text not null,
  data          date not null default current_date,
  dados         jsonb not null default '{}'::jsonb,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- Preferências que viajam entre aparelhos (ex.: seção do OneNote)
create table if not exists public.preferencias (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  dados   jsonb not null default '{}'::jsonb
);

-- Segurança: cada pessoa só vê e mexe no que é seu
do $$
declare t text;
begin
  foreach t in array array['areas','tarefas','eventos','bibliografia','editais','preferencias','metas','itens','registros'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists dono on public.%I', t);
    execute format('create policy dono on public.%I for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

create index if not exists tarefas_user_prazo on public.tarefas (user_id, prazo);
create index if not exists eventos_user_inicio on public.eventos (user_id, inicio);
create index if not exists registros_user_data on public.registros (user_id, data);
create index if not exists itens_user_tipo on public.itens (user_id, tipo);

-- Arquivos (PDFs da bibliografia, edital): pasta privada, uma subpasta por pessoa
insert into storage.buckets (id, name, public)
values ('arquivos', 'arquivos', false)
on conflict (id) do nothing;

drop policy if exists "arquivos do dono - ler"     on storage.objects;
drop policy if exists "arquivos do dono - enviar"  on storage.objects;
drop policy if exists "arquivos do dono - trocar"  on storage.objects;
drop policy if exists "arquivos do dono - apagar"  on storage.objects;

create policy "arquivos do dono - ler" on storage.objects for select to authenticated
  using (bucket_id = 'arquivos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "arquivos do dono - enviar" on storage.objects for insert to authenticated
  with check (bucket_id = 'arquivos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "arquivos do dono - trocar" on storage.objects for update to authenticated
  using (bucket_id = 'arquivos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "arquivos do dono - apagar" on storage.objects for delete to authenticated
  using (bucket_id = 'arquivos' and (storage.foldername(name))[1] = auth.uid()::text);

-- ===================== Endurecimento (v2.26, pentest) =====================
-- Privilégios que o app nunca usa (TRUNCATE ignora RLS).
revoke truncate, trigger, references on all tables in schema public from anon, authenticated;
alter default privileges in schema public revoke truncate, trigger, references on tables from anon, authenticated;
-- O endpoint de push só pode apontar para serviços de push conhecidos (evita SSRF pela função enviar-avisos).
alter table public.push_inscricoes drop constraint if exists push_endpoint_permitido;
alter table public.push_inscricoes add constraint push_endpoint_permitido check (
  endpoint ~ '^https://(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*notify\.windows\.com|([a-z0-9-]+\.)*push\.apple\.com)/[^\s]*$'
  and length(endpoint) <= 1000);
-- Limite de 50 MB por arquivo no bucket.
update storage.buckets set file_size_limit = 52428800 where id = 'arquivos';
-- Uma obra ou nota só entra uma vez na revisão espaçada, mesmo com duas telas abertas.
create unique index if not exists rev_leitura_unico on public.itens (user_id, (dados->>'ref'), (dados->>'ref_id')) where tipo = 'rev-leitura';
