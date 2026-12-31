-- Pacote beta: todo perfil criado durante a beta já nasce com o revólver e o rifle dourados (só visual).
-- Quando a beta acabar: alter table public.perfis alter column itens set default '{}';
-- (0001 já traz a versão de premiar com o modo trio.)
alter table public.perfis add column rifle text not null default 'padrao';
alter table public.perfis alter column itens set default '{pack:beta,rev:dourado,rifle:dourado}';
update public.perfis set itens = (select array_agg(distinct i) from unnest(itens || '{pack:beta,rev:dourado,rifle:dourado}'::text[]) i) where not 'pack:beta' = any(itens);

create or replace function public.equipar(p_id text) returns public.perfis language plpgsql security definer set search_path = '' as $$
declare p public.perfis; tipo text := split_part(p_id, ':', 1); k text := split_part(p_id, ':', 2);
begin
  select * into p from public.perfis where id = auth.uid() for update;
  if not found then raise exception 'Entre na sua conta.'; end if;
  if p_id <> 'rev:cano_longo' and not (p_id = any(p.itens)) then raise exception 'Você não tem este item.'; end if;
  if tipo = 'hat' then p.chapeu := case when p.chapeu = k then null else k end;
  elsif tipo = 'rev' then p.revolver := case when p.revolver = k then 'cano_longo' else k end;
  elsif tipo = 'rifle' then p.rifle := case when p.rifle = k then 'padrao' else k end;
  elsif p_id = 'gear:coldre' then p.coldre := not p.coldre;
  elsif p_id = 'gear:bandoleira' then p.bandoleira := not p.bandoleira;
  else raise exception 'Este item não se equipa.'; end if;
  update public.perfis set chapeu = p.chapeu, revolver = p.revolver, rifle = p.rifle, coldre = p.coldre, bandoleira = p.bandoleira where id = p.id returning * into p;
  return p;
end $$;
