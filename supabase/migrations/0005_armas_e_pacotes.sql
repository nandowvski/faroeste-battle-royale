-- Versão 0.026: armas, chapéus e pacotes novos. A tabela de preços sai de js/data.js.
create or replace function public.comprar(p_id text) returns public.perfis language plpgsql security definer set search_path = '' as $$
declare p public.perfis; v_preco int; v_nivel int; v_itens text[] := array[p_id]; v_base text := split_part(p_id, '@', 1); v_oferta text := split_part(p_id, '@', 2); v_agora numeric := extract(epoch from now());
begin
  select * into p from public.perfis where id = auth.uid() for update;
  if not found then raise exception 'Entre na sua conta.'; end if;
  if v_oferta <> '' and (v_oferta !~ '^[0-9]{1,9}$' or v_oferta::bigint not in (floor(v_agora / 43200)::bigint, floor((v_agora - 120) / 43200)::bigint)) then raise exception 'A loja mudou. Veja os itens novos.'; end if;
  select c.preco, c.nivel into v_preco, v_nivel from (values
    ('rev:peacemaker',300,1),('rev:schofield',300,5),('rev:vaqueiro',300,3),('rev:prata',1000,8),('rev:xerife',1000,12),('rev:barao',2000,14),('rev:escarlate',2000,17),('rev:navy',1000,10),('rev:dourado',2000,20),
    ('rifle:campo',300,1),('rifle:rancho',300,3),('rifle:patrulha',300,6),('rifle:bronze',1000,8),('rifle:azulado',1000,10),('rifle:xerife',1000,12),('rifle:dourado',2000,14),('rifle:barao',2000,17),('rifle:escarlate',2000,20),
    ('win:campo',300,1),('win:rancho',300,3),('win:patrulha',300,6),('win:bronze',1000,8),('win:azulado',1000,10),('win:xerife',1000,12),('win:dourado',2000,14),('win:barao',2000,17),('win:escarlate',2000,20),
    ('esc:campo',300,1),('esc:rancho',300,3),('esc:patrulha',300,6),('esc:bronze',1000,8),('esc:azulado',1000,10),('esc:xerife',1000,12),('esc:dourado',2000,14),('esc:barao',2000,17),('esc:escarlate',2000,20),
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
    when 'pack:barao' then array['hat:barao','rev:barao','rifle:barao']
  end) i); end if;
  if p_id = any(p.itens) then raise exception 'Você já tem este item.'; end if;
  if not p.infinito and public.nivel_de(p.xp) < v_nivel then raise exception 'Nível % necessário.', v_nivel; end if;
  if not p.infinito and p.moedas < v_preco then raise exception 'Moedas insuficientes.'; end if;
  update public.perfis set moedas = moedas - case when infinito then 0 else v_preco end, itens = (select array_agg(distinct i) from unnest(itens || v_itens) i) where id = p.id returning * into p;
  return p;
end $$;

create or replace function public.equipar(p_id text) returns public.perfis language plpgsql security definer set search_path = '' as $$
declare p public.perfis; tipo text := split_part(p_id, ':', 1); k text := split_part(p_id, ':', 2); vaga text;
begin
  select * into p from public.perfis where id = auth.uid() for update;
  if not found then raise exception 'Entre na sua conta.'; end if;
  if p_id <> 'rev:cano_longo' and not (p_id = any(p.itens)) then raise exception 'Você não tem este item.'; end if;
  vaga := case when tipo in ('hat', 'jaq', 'rev', 'rifle', 'win', 'esc') then tipo when tipo = 'gear' then split_part(split_part(k, '@', 1), '-', 1) end;
  if vaga is null then raise exception 'Este item não se equipa.'; end if;
  p.equip := case when p_id = 'rev:cano_longo' or p.equip ->> vaga = k then p.equip - vaga else p.equip || jsonb_build_object(vaga, k) end;
  update public.perfis set equip = p.equip, chapeu = split_part(p.equip ->> 'hat', '@', 1), revolver = coalesce(split_part(p.equip ->> 'rev', '@', 1), 'cano_longo'), rifle = coalesce(split_part(p.equip ->> 'rifle', '@', 1), 'padrao'), coldre = p.equip ? 'coldre', bandoleira = p.equip ? 'bandoleira' where id = p.id returning * into p;
  return p;
end $$;

-- cada abate vale 25 moedas, além do prêmio pela colocação
create or replace function public.premiar(p_colocacao integer, p_abates integer, p_modo text, p_jogadores integer, p_segundos integer) returns jsonb language plpgsql security definer set search_path = '' as $$
declare p public.perfis; v_xp int; v_moedas int; antes int; j int; a int; c int; s int; t int;
begin
  select * into p from public.perfis where id = auth.uid() for update;
  if not found then raise exception 'Entre na sua conta.'; end if;
  antes := public.nivel_de(p.xp);
  j := least(greatest(coalesce(p_jogadores, 0), 0), 50);
  c := least(greatest(coalesce(p_colocacao, j), 1), greatest(j, 1));
  a := least(greatest(coalesce(p_abates, 0), 0), greatest(j - 1, 0), 25);
  s := least(greatest(coalesce(p_segundos, 0), 0), 1800);
  if p.ultimo_premio is not null then s := least(s, extract(epoch from now() - p.ultimo_premio)::int); end if;
  if j < 30 or s < 30 or coalesce(p_modo, '') not in ('solo','dupla','trio','esquadrao')
     or (p.ultimo_premio is not null and now() - p.ultimo_premio < interval '90 seconds') then
    return jsonb_build_object('xp', 0, 'moedas', 0, 'nivelAntes', antes, 'nivelDepois', antes, 'perfil', to_jsonb(p));
  end if;
  v_xp := least(30 + a * 25 + least(s / 10, 90) + case when c = 1 then 200 when c <= 3 then 120 when c <= 10 then 60 else 0 end, 500);
  t := ceil(j / case p_modo when 'dupla' then 2.0 when 'trio' then 3.0 when 'esquadrao' then 4.0 else 1.0 end)::int;
  v_moedas := 50 + round(200.0 * (t - least(c, t)) / (t - 1))::int + a * 25 + 250 * (public.nivel_de(p.xp + v_xp) - antes);
  update public.perfis set xp = xp + v_xp, moedas = moedas + v_moedas, ultimo_premio = now() where id = p.id returning * into p;
  return jsonb_build_object('xp', v_xp, 'moedas', v_moedas, 'nivelAntes', antes, 'nivelDepois', public.nivel_de(p.xp), 'perfil', to_jsonb(p));
end $$;
