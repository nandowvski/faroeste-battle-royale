-- Loja por categoria: jaquetas, esporas e versões raras dos acessórios. Só acrescenta; as colunas antigas continuam em dia.
alter table public.perfis add column if not exists jaqueta text;
alter table public.perfis add column if not exists acess jsonb not null default '{}'::jsonb;
update public.perfis set acess = (case when coldre then '{"coldre":"coldre"}'::jsonb else '{}'::jsonb end) || (case when bandoleira then '{"bandoleira":"bandoleira"}'::jsonb else '{}'::jsonb end) where acess = '{}'::jsonb and (coldre or bandoleira);

create or replace function public.comprar(p_id text) returns public.perfis language plpgsql security definer set search_path = '' as $$
declare p public.perfis; v_preco int; v_nivel int; v_itens text[] := array[p_id];
begin
  select * into p from public.perfis where id = auth.uid() for update;
  if not found then raise exception 'Entre na sua conta.'; end if;
  select c.preco, c.nivel into v_preco, v_nivel from (values
    ('rev:peacemaker',400,1),('rev:schofield',650,5),('rev:navy',900,10),('rev:dourado',2400,20),
    ('hat:cowboy',250,1),('hat:vaqueiro',800,5),('hat:pistoleiro',1400,8),('hat:xerife',1800,12),('hat:fazendeiro',2200,16),
    ('jaq:la',400,1),('jaq:guarda_po',450,3),('jaq:couro',500,4),('jaq:la-1',1300,9),('jaq:guarda_po-1',1400,11),('jaq:couro-1',1600,13),
    ('gear:coldre',200,3),('gear:bandoleira',300,5),('gear:esporas',350,2),('gear:coldre-1',900,7),('gear:esporas-1',1000,9),('gear:bandoleira-1',1100,11),
    ('pack:fronteira',1000,10)
  ) as c(id, preco, nivel) where c.id = p_id;
  if not found then raise exception 'Item inexistente.'; end if;
  if p_id = 'pack:fronteira' then v_itens := array['pack:fronteira','hat:vaqueiro','gear:coldre','gear:bandoleira']; end if;
  if p_id = any(p.itens) then raise exception 'Você já tem este item.'; end if;
  if public.nivel_de(p.xp) < v_nivel then raise exception 'Nível % necessário.', v_nivel; end if;
  if p.moedas < v_preco then raise exception 'Moedas insuficientes.'; end if;
  update public.perfis set moedas = moedas - v_preco, itens = (select array_agg(distinct i) from unnest(itens || v_itens) i) where id = p.id returning * into p;
  return p;
end $$;

create or replace function public.equipar(p_id text) returns public.perfis language plpgsql security definer set search_path = '' as $$
declare p public.perfis; tipo text := split_part(p_id, ':', 1); k text := split_part(p_id, ':', 2); base text := split_part(k, '-', 1);
begin
  select * into p from public.perfis where id = auth.uid() for update;
  if not found then raise exception 'Entre na sua conta.'; end if;
  if p_id <> 'rev:cano_longo' and not (p_id = any(p.itens)) then raise exception 'Você não tem este item.'; end if;
  if tipo = 'hat' then p.chapeu := case when p.chapeu = k then null else k end;
  elsif tipo = 'rev' then p.revolver := case when p.revolver = k then 'cano_longo' else k end;
  elsif tipo = 'rifle' then p.rifle := case when p.rifle = k then 'padrao' else k end;
  elsif tipo = 'jaq' then p.jaqueta := case when p.jaqueta = k then null else k end;
  elsif tipo = 'gear' and base in ('coldre', 'bandoleira', 'esporas') then
    p.acess := case when p.acess ->> base = k then p.acess - base else p.acess || jsonb_build_object(base, k) end;
    p.coldre := p.acess ? 'coldre'; p.bandoleira := p.acess ? 'bandoleira';
  else raise exception 'Este item não se equipa.'; end if;
  update public.perfis set chapeu = p.chapeu, revolver = p.revolver, rifle = p.rifle, jaqueta = p.jaqueta, acess = p.acess, coldre = p.coldre, bandoleira = p.bandoleira where id = p.id returning * into p;
  return p;
end $$;
