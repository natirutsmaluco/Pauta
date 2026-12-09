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

-- Preferências que viajam entre aparelhos (ex.: seção do OneNote)
create table if not exists public.preferencias (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  dados   jsonb not null default '{}'::jsonb
);

-- Segurança: cada pessoa só vê e mexe no que é seu
do $$
declare t text;
begin
  foreach t in array array['areas','tarefas','eventos','bibliografia','editais','preferencias'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists dono on public.%I', t);
    execute format('create policy dono on public.%I for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

create index if not exists tarefas_user_prazo on public.tarefas (user_id, prazo);
create index if not exists eventos_user_inicio on public.eventos (user_id, inicio);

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
