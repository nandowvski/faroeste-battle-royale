-- quem termina a partida usando um bot ganha o XP, o prêmio do nível (se subir) e as moedas só dos abates feitos com o próprio personagem
-- p_proprios: esses abates; vazio para quem não usou bot
drop function if exists public.premiar(integer, integer, text, integer, integer, boolean);
drop function if exists public.premiar(integer, integer, text, integer, integer);
create function public.premiar(p_colocacao integer, p_abates integer, p_modo text, p_jogadores integer, p_segundos integer, p_proprios integer default null) returns jsonb language plpgsql security definer set search_path = '' as $$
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
  v_moedas := case when p_proprios is not null then least(a, greatest(p_proprios, 0)) * 25 else 50 + round(200.0 * (t - least(c, t)) / (t - 1))::int + a * 25 end + 250 * (public.nivel_de(p.xp + v_xp) - antes);
  update public.perfis set xp = xp + v_xp, moedas = moedas + v_moedas, ultimo_premio = now() where id = p.id returning * into p;
  return jsonb_build_object('xp', v_xp, 'moedas', v_moedas, 'nivelAntes', antes, 'nivelDepois', public.nivel_de(p.xp), 'perfil', to_jsonb(p));
end $$;
revoke all on function public.premiar(integer, integer, text, integer, integer, integer) from public, anon;
grant execute on function public.premiar(integer, integer, text, integer, integer, integer) to authenticated;
