-- Versão 0.025: cantil e kit na loja, preços por raridade (300, 1.000 e 2.000), prêmio por colocação e nível, moedas de boas-vindas, pacote beta maior e conta de teste com moedas infinitas.
alter table public.perfis add column if not exists infinito boolean not null default false; -- compra tudo sem gastar nem precisar de nível; só se liga à mão no banco
-- 2.000 para quem entra e mais 1.000 pela beta. Quando a beta acabar: moedas volta para 2000 e itens para '{}'.
alter table public.perfis alter column moedas set default 3000;
alter table public.perfis alter column itens set default '{pack:beta,rev:dourado,rifle:dourado,hat:pistoleiro-9,jaq:couro-9}';
update public.perfis set itens = itens || '{hat:pistoleiro-9,jaq:couro-9}'::text[], moedas = moedas + 1000 where 'pack:beta' = any(itens) and not 'hat:pistoleiro-9' = any(itens);

create or replace function public.comprar(p_id text) returns public.perfis language plpgsql security definer set search_path = '' as $$
declare p public.perfis; v_preco int; v_nivel int; v_itens text[] := array[p_id]; v_base text := split_part(p_id, '@', 1); v_oferta text := split_part(p_id, '@', 2); v_agora numeric := extract(epoch from now());
begin
  select * into p from public.perfis where id = auth.uid() for update;
  if not found then raise exception 'Entre na sua conta.'; end if;
  if v_oferta <> '' and (v_oferta !~ '^[0-9]{1,9}$' or v_oferta::bigint not in (floor(v_agora / 43200)::bigint, floor((v_agora - 120) / 43200)::bigint)) then raise exception 'A loja mudou. Veja os itens novos.'; end if;
  select c.preco, c.nivel into v_preco, v_nivel from (values
    ('rev:peacemaker',300,1),('rev:schofield',300,5),('rev:navy',1000,10),('rev:dourado',2000,20),
    ('hat:cowboy',300,1),('hat:vaqueiro',300,5),('hat:pistoleiro',1000,8),('hat:xerife',1000,12),('hat:fazendeiro',2000,16),
    ('jaq:la',300,1),('jaq:guarda_po',300,3),('jaq:couro',300,4),('jaq:la-1',1000,9),('jaq:guarda_po-1',1000,11),('jaq:couro-1',1000,13),
    ('gear:coldre',300,3),('gear:bandoleira',300,5),('gear:esporas',300,2),('gear:coldre-1',1000,7),('gear:esporas-1',1000,9),('gear:bandoleira-1',1000,11),
    ('jaq:la-2',2000,15),('jaq:guarda_po-2',2000,17),('jaq:couro-2',2000,18),('gear:coldre-2',2000,14),('gear:esporas-2',2000,15),('gear:bandoleira-2',2000,16),
    ('gear:kit',300,1),('gear:kit-1',1000,7),('gear:kit-2',2000,13),('gear:cantilm',300,2),('gear:cantilm-1',1000,8),('gear:cantilm-2',2000,13),
    ('pack:fronteira',750,10)
  ) as c(id, preco, nivel) where c.id = v_base;
  if not found then raise exception 'Item inexistente.'; end if;
  if p_id = 'pack:fronteira' then v_itens := array['pack:fronteira','hat:vaqueiro','gear:coldre','gear:bandoleira']; end if;
  if p_id = any(p.itens) then raise exception 'Você já tem este item.'; end if;
  if not p.infinito and public.nivel_de(p.xp) < v_nivel then raise exception 'Nível % necessário.', v_nivel; end if;
  if not p.infinito and p.moedas < v_preco then raise exception 'Moedas insuficientes.'; end if;
  update public.perfis set moedas = moedas - case when infinito then 0 else v_preco end, itens = (select array_agg(distinct i) from unnest(itens || v_itens) i) where id = p.id returning * into p;
  return p;
end $$;

-- prêmio de fim de partida: conferido e limitado no servidor
create or replace function public.premiar(p_colocacao int, p_abates int, p_modo text, p_jogadores int, p_segundos int)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare p public.perfis; v_xp int; v_moedas int; antes int; j int; a int; c int; s int; t int;
begin
  select * into p from public.perfis where id = auth.uid() for update;
  if not found then raise exception 'Entre na sua conta.'; end if;
  antes := public.nivel_de(p.xp);
  j := least(greatest(coalesce(p_jogadores, 0), 0), 50);
  c := least(greatest(coalesce(p_colocacao, j), 1), greatest(j, 1));
  a := least(greatest(coalesce(p_abates, 0), 0), greatest(j - 1, 0), 25);
  s := least(greatest(coalesce(p_segundos, 0), 0), 1800);
  -- o tempo de jogo não pode passar do tempo real desde o último prêmio
  if p.ultimo_premio is not null then s := least(s, extract(epoch from now() - p.ultimo_premio)::int); end if;
  if j < 30 or s < 30 or coalesce(p_modo, '') not in ('solo','dupla','trio','esquadrao')
     or (p.ultimo_premio is not null and now() - p.ultimo_premio < interval '90 seconds') then
    return jsonb_build_object('xp', 0, 'moedas', 0, 'nivelAntes', antes, 'nivelDepois', antes, 'perfil', to_jsonb(p));
  end if;
  v_xp := least(30 + a * 25 + least(s / 10, 90) + case when c = 1 then 200 when c <= 3 then 120 when c <= 10 then 60 else 0 end, 500);
  -- moedas pela colocação (250 para quem vence, 50 para o último) e 250 por nível que subir
  t := ceil(j / case p_modo when 'dupla' then 2.0 when 'trio' then 3.0 when 'esquadrao' then 4.0 else 1.0 end)::int;
  v_moedas := 50 + round(200.0 * (t - least(c, t)) / (t - 1))::int + 250 * (public.nivel_de(p.xp + v_xp) - antes);
  update public.perfis set xp = xp + v_xp, moedas = moedas + v_moedas, ultimo_premio = now() where id = p.id returning * into p;
  return jsonb_build_object('xp', v_xp, 'moedas', v_moedas, 'nivelAntes', antes, 'nivelDepois', public.nivel_de(p.xp), 'perfil', to_jsonb(p));
end $$;

-- níveis: rápido até o 10, mais lento até o 20 e bem mais lento até o 30
create or replace function public.nivel_de(p_xp int) returns int language plpgsql immutable set search_path = '' as $$
declare lv int := 1; x int := p_xp; n int;
begin
  while lv < 30 loop
    n := case when lv < 10 then 150 + (lv - 1) * 20 when lv < 20 then 600 + (lv - 10) * 60 else 2000 + (lv - 20) * 200 end;
    exit when x < n; x := x - n; lv := lv + 1;
  end loop;
  return lv;
end $$;
