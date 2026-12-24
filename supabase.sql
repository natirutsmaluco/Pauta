-- =====================================================================
-- PAUTA · banco de dados no Supabase
-- Cole TUDO isto em: Supabase > SQL Editor > New query > Run.
-- Pode rodar de novo sem problema: o que já existe é mantido.
--   Parte 1: tabelas e regra do dono (cada pessoa só alcança o que é seu)
--   Parte 2: proteções (sessão de dois dias, segundo fator, registro de acessos, cópia semanal, conferência diária)
-- =====================================================================
begin;
create extension if not exists pgcrypto;
create extension if not exists pg_cron;

-- Áreas da vida (Trabalho, Estudos, Pessoal...)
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

-- Editais (seleções, concursos)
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

-- Avisos com o app fechado: a fila dos próximos dias e os aparelhos inscritos
create table if not exists public.avisos (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users on delete cascade,
  quando        timestamptz not null,
  titulo        text not null,
  corpo         text,
  url           text,
  chave         text,
  enviado_em    timestamptz,
  criado_em     timestamptz not null default now()
);
create table if not exists public.push_inscricoes (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users on delete cascade,
  endpoint      text not null unique,
  p256dh        text not null,
  auth          text not null,
  aparelho      text,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- Regra do dono: cada pessoa só vê e mexe no que é seu
do $$
declare t text;
begin
  foreach t in array array['areas','tarefas','eventos','bibliografia','editais','preferencias','metas','itens','registros','avisos','push_inscricoes'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists dono on public.%I', t);
    execute format('create policy dono on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('revoke all on public.%I from anon', t);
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

-- O endpoint de push só pode apontar para serviços de push conhecidos.
alter table public.push_inscricoes drop constraint if exists push_endpoint_permitido;
alter table public.push_inscricoes add constraint push_endpoint_permitido check (
  endpoint ~ '^https://(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*notify\.windows\.com|([a-z0-9-]+\.)*push\.apple\.com)/[^\s]*$'
  and length(endpoint) <= 1000);
-- Limite de 50 MB por arquivo no bucket.
update storage.buckets set file_size_limit = 52428800 where id = 'arquivos';
-- Uma obra ou nota só entra uma vez na revisão espaçada, mesmo com duas telas abertas.
create unique index if not exists rev_leitura_unico on public.itens (user_id, (dados->>'ref'), (dados->>'ref_id')) where tipo = 'rev-leitura';

-- =====================================================================
-- PARTE 2 · PROTEÇÕES
-- =====================================================================
-- sessão de dois dias, porteiro (sessão em vigor + segundo fator), registro de acessos e alertas
create schema if not exists seguranca;
revoke all on schema seguranca from public;
grant usage on schema seguranca to authenticated, supabase_auth_admin;

create table if not exists public.seguranca_eventos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tipo text not null check (tipo in ('entrada','saida','senha','fator','verificacao')),
  em timestamptz not null default now(),
  dados jsonb not null default '{}'::jsonb
);
create index if not exists seguranca_eventos_dono on public.seguranca_eventos (user_id, em desc);
alter table public.seguranca_eventos enable row level security;
revoke all on public.seguranca_eventos from public, anon, authenticated;
grant select on public.seguranca_eventos to authenticated;
drop policy if exists "dono le" on public.seguranca_eventos;
create policy "dono le" on public.seguranca_eventos for select to authenticated using (user_id = (select auth.uid()));

-- prazo: toda sessão nova vence dois dias depois do login (o próprio servidor de login recusa a renovação depois disso)
create or replace function seguranca.prazo_da_sessao() returns trigger language plpgsql security definer set search_path to '' as $f$
begin
  new.not_after := least(coalesce(new.not_after, 'infinity'::timestamptz), coalesce(new.created_at, pg_catalog.now()) + interval '2 days');
  return new;
end $f$;
drop trigger if exists pauta_prazo_da_sessao on auth.sessions;
create trigger pauta_prazo_da_sessao before insert on auth.sessions for each row execute function seguranca.prazo_da_sessao();

-- porteiro: cada pedido ao banco confere se a sessão ainda existe, se está no prazo e, com o segundo fator ligado, se ele foi usado
create or replace function seguranca.porteiro() returns boolean language plpgsql stable security definer set search_path to '' as $f$
declare j jsonb := auth.jwt(); s record;
begin
  select x.user_id, coalesce(x.not_after, x.created_at + interval '2 days') vence into s from auth.sessions x where x.id = nullif(j->>'session_id', '')::uuid;
  if s.user_id is null or s.user_id is distinct from auth.uid() or s.vence <= pg_catalog.now() then
    raise sqlstate 'PT401' using message = 'Sessão encerrada', hint = 'Entre de novo.';
  end if;
  if coalesce(j->>'aal', 'aal1') <> 'aal2' and exists (select 1 from auth.mfa_factors f where f.user_id = s.user_id and f.status = 'verified') then
    raise sqlstate 'PT401' using message = 'Falta o segundo fator', hint = 'Informe o código do celular.';
  end if;
  return true;
end $f$;

do $f$ declare t text; begin
  for t in select c.relname from pg_catalog.pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' loop
    execute format('drop policy if exists porteiro on public.%I', t);
    execute format('create policy porteiro on public.%I as restrictive for all to authenticated using ((select seguranca.porteiro())) with check ((select seguranca.porteiro()))', t);
  end loop;
end $f$;
drop policy if exists porteiro on storage.objects;
create policy porteiro on storage.objects as restrictive for all to authenticated using ((select seguranca.porteiro())) with check ((select seguranca.porteiro()));
-- aviso de segurança não pode ser apagado nem mudado pelo app (só enviado)
drop policy if exists "aviso de seguranca fica" on public.avisos;
create policy "aviso de seguranca fica" on public.avisos as restrictive for delete to authenticated using (coalesce(chave, '') not like 'seguranca:%');
drop policy if exists "aviso de seguranca nao muda" on public.avisos;
create policy "aviso de seguranca nao muda" on public.avisos as restrictive for update to authenticated using (coalesce(chave, '') not like 'seguranca:%');

-- registro: nome do aparelho, evento e alerta por notificação
create or replace function seguranca.aparelho(ua text) returns text language sql immutable set search_path to '' as $f$
  select case when coalesce(ua, '') = '' then 'aparelho desconhecido' else
    (case when ua ~* 'edga?/|edgios' then 'Edge' when ua ~* 'opr/|opera' then 'Opera' when ua ~* 'samsungbrowser' then 'Samsung Internet' when ua ~* 'firefox|fxios' then 'Firefox' when ua ~* 'chrome|crios' then 'Chrome' when ua ~* 'safari' then 'Safari' else 'outro programa' end)
    || ' no ' || (case when ua ~* 'iphone|ipad' then 'iPhone ou iPad' when ua ~* 'android' then 'Android' when ua ~* 'windows' then 'Windows' when ua ~* 'mac os|macintosh' then 'Mac' when ua ~* 'linux|cros' then 'Linux' else 'sistema desconhecido' end) end
$f$;
create or replace function seguranca.avisar(u uuid, titulo text, corpo text, k text) returns void language sql set search_path to '' as $f$
  insert into public.avisos (user_id, quando, titulo, corpo, url, chave) values (u, pg_catalog.now(), titulo, corpo, './#ajustes/seguranca', 'seguranca:' || k)
$f$;
create or replace function seguranca.ao_mudar_sessao() returns trigger language plpgsql security definer set search_path to '' as $f$
declare ap text; novo boolean;
begin
  begin
    if tg_op = 'INSERT' then
      ap := seguranca.aparelho(new.user_agent);
      novo := not exists (select 1 from public.seguranca_eventos e where e.user_id = new.user_id and e.tipo = 'entrada' and e.dados->>'aparelho' = ap);
      insert into public.seguranca_eventos (user_id, tipo, dados) values (new.user_id, 'entrada', jsonb_strip_nulls(jsonb_build_object('sessao', new.id, 'aparelho', ap, 'ip', host(new.ip), 'vence', new.not_after, 'novo', nullif(novo, false))));
      if novo then perform seguranca.avisar(new.user_id, 'Aparelho novo no Pauta', ap || ', às ' || to_char(now() at time zone 'America/Sao_Paulo', 'HH24:MI') || '. Se não foi você, encerre os outros acessos e troque a senha.', 'entrada:' || new.id); end if;
    elsif tg_op = 'DELETE' then
      if exists (select 1 from auth.users where id = old.user_id) then
        insert into public.seguranca_eventos (user_id, tipo, dados) values (old.user_id, 'saida', jsonb_build_object('sessao', old.id, 'aparelho', seguranca.aparelho(old.user_agent), 'motivo', case when old.not_after <= now() then 'prazo' else 'saida' end));
      end if;
    end if;
  exception when others then raise warning 'seguranca.ao_mudar_sessao: %', sqlerrm; -- o registro nunca impede o login nem a saída
  end;
  return null;
end $f$;
drop trigger if exists pauta_registro_de_acesso on auth.sessions;
create trigger pauta_registro_de_acesso after insert or delete on auth.sessions for each row execute function seguranca.ao_mudar_sessao();

create or replace function seguranca.ao_mudar_conta() returns trigger language plpgsql security definer set search_path to '' as $f$
begin
  begin
    if tg_table_name = 'users' then
      if new.encrypted_password is distinct from old.encrypted_password then
        insert into public.seguranca_eventos (user_id, tipo) values (new.id, 'senha');
        perform seguranca.avisar(new.id, 'Senha do Pauta trocada', 'Às ' || to_char(now() at time zone 'America/Sao_Paulo', 'HH24:MI') || '. Se não foi você, use "Esqueci a senha" agora.', 'senha:' || gen_random_uuid());
      end if;
    elsif tg_op = 'DELETE' then
      if old.status = 'verified' and exists (select 1 from auth.users where id = old.user_id) then
        insert into public.seguranca_eventos (user_id, tipo, dados) values (old.user_id, 'fator', '{"acao":"desligado"}');
        perform seguranca.avisar(old.user_id, 'Segundo fator desligado no Pauta', 'Se não foi você, troque a senha e ligue de novo.', 'fator:' || gen_random_uuid());
      end if;
    elsif new.status = 'verified' and (tg_op = 'INSERT' or old.status is distinct from new.status) then
      insert into public.seguranca_eventos (user_id, tipo, dados) values (new.user_id, 'fator', '{"acao":"ligado"}');
    end if;
  exception when others then raise warning 'seguranca.ao_mudar_conta: %', sqlerrm;
  end;
  return null;
end $f$;
drop trigger if exists pauta_registro_de_senha on auth.users;
create trigger pauta_registro_de_senha after update of encrypted_password on auth.users for each row execute function seguranca.ao_mudar_conta();
drop trigger if exists pauta_registro_de_fator on auth.mfa_factors;
create trigger pauta_registro_de_fator after insert or update of status or delete on auth.mfa_factors for each row execute function seguranca.ao_mudar_conta();

revoke truncate, references, trigger on all tables in schema public from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke all on functions from public, anon, authenticated;

-- cadastro fechado também no banco; para abrir um dia, por SQL: set local pauta.cadastro = 'aberto'
create or replace function seguranca.cadastro_fechado() returns trigger language plpgsql security definer set search_path to '' as $f$
begin
  if coalesce(current_setting('pauta.cadastro', true), '') <> 'aberto' and exists (select 1 from auth.users) then raise exception 'Cadastro fechado.' using errcode = '42501'; end if;
  return new;
end $f$;
drop trigger if exists pauta_cadastro_fechado on auth.users;
create trigger pauta_cadastro_fechado before insert on auth.users for each row execute function seguranca.cadastro_fechado();

-- cópia semanal dentro do banco, fora do alcance do app e de quem roubar uma sessão (guarda as 8 últimas)
create table if not exists seguranca.copias (id bigint generated always as identity primary key, em timestamptz not null default now(), motivo text not null, linhas int not null, dados jsonb not null);
create table if not exists seguranca.testes (em timestamptz not null default now(), resultado text not null);
alter table seguranca.copias enable row level security;
alter table seguranca.testes enable row level security;
create or replace function seguranca.tabelas() returns text[] language sql immutable set search_path to '' as $f$ select array['areas','metas','tarefas','eventos','bibliografia','editais','itens','registros','preferencias'] $f$;
create or replace function seguranca.copiar(p_motivo text default 'semanal') returns bigint language plpgsql set search_path to '' as $f$
declare t text; j jsonb; d jsonb := '{}'; n int := 0; antes int; novo bigint;
begin
  foreach t in array seguranca.tabelas() loop
    execute format('select coalesce(jsonb_agg(to_jsonb(x)), ''[]''::jsonb) from public.%I x', t) into j;
    d := d || jsonb_build_object(t, j); n := n + jsonb_array_length(j);
  end loop;
  select linhas into antes from seguranca.copias order by em desc, id desc limit 1;
  insert into seguranca.copias (motivo, linhas, dados) values (p_motivo, n, d) returning id into novo;
  -- se os dados encolheram muito, guarda as cópias antigas em vez de girar a fila
  if antes is null or n >= antes / 2 then delete from seguranca.copias c where c.id not in (select id from seguranca.copias order by em desc, id desc limit 8); end if;
  return novo;
end $f$;
create or replace function seguranca.restaurar(p_copia bigint, p_tabelas text[] default null, p_substituir boolean default false) returns text language plpgsql set search_path to '' as $f$
declare t text; n int; o text := ''; c jsonb;
begin
  select dados into c from seguranca.copias where id = p_copia; if c is null then raise exception 'Cópia % não existe.', p_copia; end if;
  perform seguranca.copiar('antes de restaurar');
  foreach t in array coalesce(p_tabelas, seguranca.tabelas()) loop
    if not (t = any (seguranca.tabelas())) then raise exception 'Tabela % não faz parte da cópia.', t; end if;
    if p_substituir then execute format('delete from public.%I', t); end if;
    execute format('insert into public.%I select * from jsonb_populate_recordset(null::public.%I, $1) on conflict do nothing', t, t) using c->t;
    get diagnostics n = row_count; o := o || t || ': ' || n || '; ';
  end loop;
  return o;
end $f$;

-- conferência diária: limpa o que venceu, confere as travas e só avisa quando algo está fora do lugar
create or replace function seguranca.vigiar() returns jsonb language plpgsql set search_path to '' as $f$
declare p text[] := '{}'; t text; u uuid; n int; r jsonb;
begin
  delete from auth.sessions where coalesce(not_after, created_at + interval '2 days') <= now();
  delete from cron.job_run_details where end_time < now() - interval '3 days';
  delete from public.seguranca_eventos where em < now() - interval '180 days' or (tipo = 'verificacao' and em < now() - interval '30 days');
  select string_agg(c.relname, ', ') into t from pg_catalog.pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind in ('r','p') and not c.relrowsecurity; if t is not null then p := p || ('Tabela sem controle por linha: ' || t); end if;
  select string_agg(c.relname, ', ') into t from pg_catalog.pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind in ('r','p') and not exists (select 1 from pg_catalog.pg_policy k where k.polrelid = c.oid and k.polname = 'porteiro' and not k.polpermissive); if t is not null then p := p || ('Tabela sem porteiro: ' || t); end if;
  select string_agg(tablename || ' (' || policyname || ')', ', ') into t from pg_catalog.pg_policies where schemaname = 'public' and permissive = 'PERMISSIVE' and (roles <> '{authenticated}'::name[] or coalesce(qual, with_check, '') not ilike '%auth.uid()%'); if t is not null then p := p || ('Regra que não confere o dono: ' || t); end if;
  select string_agg(c.relname, ', ') into t from pg_catalog.pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind in ('r','p','v','m') and (has_table_privilege('anon', c.oid, 'select') or has_table_privilege('anon', c.oid, 'insert') or has_table_privilege('anon', c.oid, 'update') or has_table_privilege('anon', c.oid, 'delete')); if t is not null then p := p || ('Tabela aberta a quem não fez login: ' || t); end if;
  select string_agg(f.proname, ', ') into t from pg_catalog.pg_proc f where f.pronamespace = 'public'::regnamespace and (has_function_privilege('anon', f.oid, 'execute') or has_function_privilege('authenticated', f.oid, 'execute')); if t is not null then p := p || ('Função exposta: ' || t); end if;
  select count(*) into n from auth.users; if n > 1 then p := p || ('Há ' || n || ' usuários cadastrados; o esperado é 1'); end if;
  select string_agg(id, ', ') into t from storage.buckets where public; if t is not null then p := p || ('Pasta de arquivos pública: ' || t); end if;
  select count(*) into n from pg_catalog.pg_trigger where tgname in ('pauta_prazo_da_sessao','pauta_registro_de_acesso','pauta_registro_de_senha','pauta_registro_de_fator','pauta_cadastro_fechado') and tgenabled <> 'D'; if n < 5 then p := p || ('Só ' || n || ' de 5 gatilhos de segurança estão ligados'); end if;
  if exists (select 1 from auth.sessions where not_after is null or not_after > now() + interval '49 hours') then p := p || 'Há sessão sem o prazo de dois dias'::text; end if;
  if not exists (select 1 from seguranca.copias where em > now() - interval '9 days') then p := p || 'A cópia semanal está atrasada'::text; end if;
  select linhas - lag(linhas) over (order by em, id) into n from seguranca.copias where motivo <> 'antes de restaurar' order by em desc, id desc limit 1; if n < -100 then p := p || ('A última cópia tem ' || -n || ' linhas a menos que a anterior'); end if;
  select count(*) into n from cron.job_run_details where status = 'failed' and start_time > now() - interval '1 day'; if n > 20 then p := p || ('Tarefas do banco falharam ' || n || ' vezes em um dia'); end if;
  u := (select id from auth.users order by created_at limit 1);
  r := jsonb_build_object('ok', cardinality(p) = 0, 'problemas', to_jsonb(p));
  if cardinality(p) > 0 and not exists (select 1 from public.seguranca_eventos e where e.tipo = 'verificacao' and e.em > now() - interval '7 days' and e.dados = r) then perform seguranca.avisar(u, 'Segurança do Pauta: algo para conferir', left(array_to_string(p, '; '), 350), 'vigia:' || gen_random_uuid()); end if;
  insert into public.seguranca_eventos (user_id, tipo, dados) values (u, 'verificacao', r);
  return r;
end $f$;

revoke all on all functions in schema seguranca from public, anon, authenticated;
revoke all on all tables in schema seguranca from public, anon, authenticated;
grant execute on function seguranca.porteiro() to authenticated;
grant execute on function seguranca.prazo_da_sessao(), seguranca.ao_mudar_sessao(), seguranca.ao_mudar_conta(), seguranca.cadastro_fechado() to supabase_auth_admin;

-- sessões abertas hoje: as usadas nos últimos dois dias ganham dois dias; as abandonadas vencem agora
update auth.sessions set not_after = case when coalesce(refreshed_at, created_at at time zone 'utc') > (now() at time zone 'utc') - interval '2 days' then now() + interval '2 days' else now() end where not_after is null;
insert into public.seguranca_eventos (user_id, tipo, em, dados) select user_id, 'entrada', created_at, jsonb_strip_nulls(jsonb_build_object('sessao', id, 'aparelho', seguranca.aparelho(user_agent), 'ip', host(ip), 'vence', not_after)) from auth.sessions s where not exists (select 1 from public.seguranca_eventos e where e.tipo = 'entrada' and e.dados->>'sessao' = s.id::text);

select seguranca.copiar('primeira') where not exists (select 1 from seguranca.copias);
select seguranca.vigiar() where exists (select 1 from auth.users);
select cron.schedule('pauta-vigia', '20 9 * * *', 'select seguranca.vigiar()');
select cron.schedule('pauta-copia-semanal', '40 6 * * 0', 'select seguranca.copiar()');
commit;
