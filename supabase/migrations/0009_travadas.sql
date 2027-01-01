-- Registro das travadas: cada partida grava a versão, a placa de vídeo e os piores quadros. Sem nome, sem conta e sem endereço.
create table if not exists public.travadas (
  id bigint generated always as identity primary key,
  quando timestamptz not null default now(),
  versao text not null,
  placa text not null,
  dados jsonb not null
);
alter table public.travadas enable row level security; -- sem regra nenhuma: ninguém lê nem escreve direto na tabela
revoke all on public.travadas from anon, authenticated;
create or replace function public.registrar_travadas(p_versao text, p_placa text, p_dados jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_dados is null or pg_catalog.octet_length(p_dados::text) > 6000 then return; end if;
  if (select pg_catalog.count(*) from public.travadas where quando > pg_catalog.now() - interval '1 hour') >= 200 then return; end if;
  if (select pg_catalog.count(*) from public.travadas) >= 5000 then return; end if;
  insert into public.travadas (versao, placa, dados) values (pg_catalog.left(coalesce(p_versao, '?'), 20), pg_catalog.left(coalesce(p_placa, '?'), 120), p_dados);
end $$;
revoke all on function public.registrar_travadas(text, text, jsonb) from public;
grant execute on function public.registrar_travadas(text, text, jsonb) to anon, authenticated;
create index if not exists travadas_quando on public.travadas (quando);
