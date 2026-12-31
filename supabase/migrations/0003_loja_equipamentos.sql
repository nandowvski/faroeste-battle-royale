-- Loja por categoria, com poderes sorteados a cada 12 horas ('hat:cowboy@123' = oferta 123). Só acrescenta; as colunas antigas continuam em dia.
alter table public.perfis add column if not exists equip jsonb not null default '{}'::jsonb;
update public.perfis set equip = jsonb_strip_nulls(jsonb_build_object('hat', chapeu, 'rev', nullif(revolver, 'cano_longo'), 'rifle', nullif(rifle, 'padrao'), 'coldre', case when coldre then 'coldre' end, 'bandoleira', case when bandoleira then 'bandoleira' end)) where equip = '{}'::jsonb;

create or replace function public.comprar(p_id text) returns public.perfis language plpgsql security definer set search_path = '' as $$
declare p public.perfis; v_preco int; v_nivel int; v_itens text[] := array[p_id]; v_base text := split_part(p_id, '@', 1); v_oferta text := split_part(p_id, '@', 2); v_agora numeric := extract(epoch from now());
begin
  select * into p from public.perfis where id = auth.uid() for update;
  if not found then raise exception 'Entre na sua conta.'; end if;
  if v_oferta <> '' and (v_oferta !~ '^[0-9]{1,9}$' or v_oferta::bigint not in (floor(v_agora / 43200)::bigint, floor((v_agora - 120) / 43200)::bigint)) then raise exception 'A loja mudou. Veja os itens novos.'; end if;
  select c.preco, c.nivel into v_preco, v_nivel from (values
    ('rev:peacemaker',400,1),('rev:schofield',650,5),('rev:navy',900,10),('rev:dourado',2400,20),
    ('hat:cowboy',250,1),('hat:vaqueiro',800,5),('hat:pistoleiro',1400,8),('hat:xerife',1800,12),('hat:fazendeiro',2200,16),
    ('jaq:la',400,1),('jaq:guarda_po',450,3),('jaq:couro',500,4),('jaq:la-1',1300,9),('jaq:guarda_po-1',1400,11),('jaq:couro-1',1600,13),
    ('gear:coldre',200,3),('gear:bandoleira',300,5),('gear:esporas',350,2),('gear:coldre-1',900,7),('gear:esporas-1',1000,9),('gear:bandoleira-1',1100,11),
    ('jaq:la-2',4000,15),('jaq:guarda_po-2',4200,17),('jaq:couro-2',4500,18),('gear:coldre-2',2600,14),('gear:esporas-2',2600,15),('gear:bandoleira-2',2800,16),
    ('pack:fronteira',1000,10)
  ) as c(id, preco, nivel) where c.id = v_base;
  if not found then raise exception 'Item inexistente.'; end if;
  if p_id = 'pack:fronteira' then v_itens := array['pack:fronteira','hat:vaqueiro','gear:coldre','gear:bandoleira']; end if;
  if p_id = any(p.itens) then raise exception 'Você já tem este item.'; end if;
  if public.nivel_de(p.xp) < v_nivel then raise exception 'Nível % necessário.', v_nivel; end if;
  if p.moedas < v_preco then raise exception 'Moedas insuficientes.'; end if;
  update public.perfis set moedas = moedas - v_preco, itens = (select array_agg(distinct i) from unnest(itens || v_itens) i) where id = p.id returning * into p;
  return p;
end $$;

create or replace function public.equipar(p_id text) returns public.perfis language plpgsql security definer set search_path = '' as $$
declare p public.perfis; tipo text := split_part(p_id, ':', 1); k text := split_part(p_id, ':', 2); vaga text;
begin
  select * into p from public.perfis where id = auth.uid() for update;
  if not found then raise exception 'Entre na sua conta.'; end if;
  if p_id <> 'rev:cano_longo' and not (p_id = any(p.itens)) then raise exception 'Você não tem este item.'; end if;
  vaga := case when tipo in ('hat', 'jaq', 'rev', 'rifle') then tipo when tipo = 'gear' then split_part(split_part(k, '@', 1), '-', 1) end;
  if vaga is null then raise exception 'Este item não se equipa.'; end if;
  p.equip := case when p_id = 'rev:cano_longo' or p.equip ->> vaga = k then p.equip - vaga else p.equip || jsonb_build_object(vaga, k) end;
  update public.perfis set equip = p.equip, chapeu = split_part(p.equip ->> 'hat', '@', 1), revolver = coalesce(split_part(p.equip ->> 'rev', '@', 1), 'cano_longo'), rifle = coalesce(split_part(p.equip ->> 'rifle', '@', 1), 'padrao'), coldre = p.equip ? 'coldre', bandoleira = p.equip ? 'bandoleira' where id = p.id returning * into p;
  return p;
end $$;
