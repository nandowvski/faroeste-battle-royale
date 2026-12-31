-- Versão 0.026: na loja, só revólveres entre as armas (o rifle dourado é presente da beta). A tabela de preços sai de js/data.js.
create or replace function public.comprar(p_id text) returns public.perfis language plpgsql security definer set search_path = '' as $$
declare p public.perfis; v_preco int; v_nivel int; v_itens text[] := array[p_id]; v_base text := split_part(p_id, '@', 1); v_oferta text := split_part(p_id, '@', 2); v_agora numeric := extract(epoch from now());
begin
  select * into p from public.perfis where id = auth.uid() for update;
  if not found then raise exception 'Entre na sua conta.'; end if;
  if v_oferta <> '' and (v_oferta !~ '^[0-9]{1,9}$' or v_oferta::bigint not in (floor(v_agora / 43200)::bigint, floor((v_agora - 120) / 43200)::bigint)) then raise exception 'A loja mudou. Veja os itens novos.'; end if;
  select c.preco, c.nivel into v_preco, v_nivel from (values
    ('rev:peacemaker',300,1),('rev:schofield',300,5),('rev:navy',1000,10),('rev:dourado',2000,20),
    ('hat:cowboy',300,1),('hat:vaqueiro',300,5),('hat:rancheiro',300,3),('hat:apostador',1000,10),('hat:barao',2000,14),('hat:mariachi',2000,18),('hat:pistoleiro',1000,8),('hat:xerife',1000,12),('hat:fazendeiro',2000,16),
    ('jaq:couro',300,4),('jaq:couro-1',1000,13),('jaq:couro-2',2000,18),('jaq:guarda_po',300,3),('jaq:guarda_po-1',1000,11),('jaq:guarda_po-2',2000,17),('jaq:la',300,1),('jaq:la-1',1000,9),('jaq:la-2',2000,15),
    ('gear:cantilm',300,2),('gear:cantilm-1',1000,8),('gear:cantilm-2',2000,13),('gear:kit',300,1),('gear:kit-1',1000,7),('gear:kit-2',2000,13),('gear:bandoleira',300,5),('gear:bandoleira-1',1000,11),('gear:bandoleira-2',2000,16),('gear:coldre',300,3),('gear:coldre-1',1000,7),('gear:coldre-2',2000,14),('gear:esporas',300,2),('gear:esporas-1',1000,9),('gear:esporas-2',2000,15),
    ('pack:novato',750,3),('pack:fronteira',2500,10),('pack:barao',5000,17)
  ) as c(id, preco, nivel) where c.id = v_base;
  if not found then raise exception 'Item inexistente.'; end if;
  -- os itens de um pacote vêm com os efeitos da oferta de agora
  if p_id like 'pack:%' then v_itens := v_itens || (select array_agg(i || '@' || floor(v_agora / 43200)::bigint) from unnest(case p_id
    when 'pack:novato' then array['hat:cowboy','gear:coldre','gear:bandoleira']
    when 'pack:fronteira' then array['hat:pistoleiro','jaq:couro-1','gear:esporas-1']
    when 'pack:barao' then array['hat:barao','rev:dourado','jaq:guarda_po-2']
  end) i); end if;
  if p_id = any(p.itens) then raise exception 'Você já tem este item.'; end if;
  if not p.infinito and public.nivel_de(p.xp) < v_nivel then raise exception 'Nível % necessário.', v_nivel; end if;
  if not p.infinito and p.moedas < v_preco then raise exception 'Moedas insuficientes.'; end if;
  update public.perfis set moedas = moedas - case when infinito then 0 else v_preco end, itens = (select array_agg(distinct i) from unnest(itens || v_itens) i) where id = p.id returning * into p;
  return p;
end $$;

