-- Faroeste Battle Royale: perfis, amizades e convites. O cliente só LÊ; toda escrita passa por funções.
create table public.perfis (
  id uuid primary key references auth.users(id) on delete cascade,
  login text not null unique,
  nick text not null,
  xp int not null default 0 check (xp >= 0),
  moedas int not null default 0 check (moedas >= 0),
  personagem text not null default 'cowboy',
  chapeu text,
  revolver text not null default 'cano_longo',
  coldre boolean not null default false,
  bandoleira boolean not null default false,
  itens text[] not null default '{}',
  ultimo_premio timestamptz,
  criado timestamptz not null default now()
);
create unique index perfis_nick_idx on public.perfis (lower(nick));

create table public.amizades (
  de uuid not null references public.perfis(id) on delete cascade,
  para uuid not null references public.perfis(id) on delete cascade,
  aceita boolean not null default false,
  criado timestamptz not null default now(),
  primary key (de, para), check (de <> para)
);
create index amizades_para_idx on public.amizades (para);

create table public.convites (
  id bigint generated always as identity primary key,
  de uuid not null references public.perfis(id) on delete cascade,
  para uuid not null references public.perfis(id) on delete cascade,
  nick text not null,
  codigo text not null,
  criado timestamptz not null default now()
);
create index convites_para_idx on public.convites (para);
create index convites_de_idx on public.convites (de, criado);

-- tentativas de login / criação (só o servidor acessa)
create table public.tentativas (chave text not null, criado timestamptz not null default now());
create index tentativas_idx on public.tentativas (chave, criado);

alter table public.perfis enable row level security;
alter table public.amizades enable row level security;
alter table public.convites enable row level security;
alter table public.tentativas enable row level security;

revoke all on public.perfis, public.amizades, public.convites, public.tentativas from anon, authenticated;
grant select on public.perfis, public.amizades, public.convites to authenticated;
create policy perfil_proprio on public.perfis for select to authenticated using (id = (select auth.uid()));
create policy amizade_propria on public.amizades for select to authenticated using ((select auth.uid()) in (de, para));
create policy convite_recebido on public.convites for select to authenticated using (para = (select auth.uid()));
alter publication supabase_realtime add table public.convites;

create function public.nivel_de(p_xp int) returns int language plpgsql immutable set search_path = '' as $$
declare lv int := 1; x int := p_xp;
begin
  while lv < 30 and x >= 200 + (lv - 1) * 90 loop x := x - (200 + (lv - 1) * 90); lv := lv + 1; end loop;
  return lv;
end $$;

create function public.comprar(p_id text) returns public.perfis language plpgsql security definer set search_path = '' as $$
declare p public.perfis; v_preco int; v_nivel int; v_itens text[] := array[p_id];
begin
  select * into p from public.perfis where id = auth.uid() for update;
  if not found then raise exception 'Entre na sua conta.'; end if;
  select c.preco, c.nivel into v_preco, v_nivel from (values
    ('rev:peacemaker',400,1),('rev:schofield',650,5),('rev:navy',900,10),('rev:dourado',2400,20),
    ('hat:cowboy',250,1),('hat:vaqueiro',800,5),('hat:pistoleiro',1400,8),('hat:xerife',1800,12),('hat:fazendeiro',2200,16),
    ('gear:coldre',200,3),('gear:bandoleira',300,5),('pack:fronteira',1000,10)
  ) as c(id, preco, nivel) where c.id = p_id;
  if not found then raise exception 'Item inexistente.'; end if;
  if p_id = 'pack:fronteira' then v_itens := array['pack:fronteira','hat:vaqueiro','gear:coldre','gear:bandoleira']; end if;
  if p_id = any(p.itens) then raise exception 'Você já tem este item.'; end if;
  if public.nivel_de(p.xp) < v_nivel then raise exception 'Nível % necessário.', v_nivel; end if;
  if p.moedas < v_preco then raise exception 'Moedas insuficientes.'; end if;
  update public.perfis set moedas = moedas - v_preco,
    itens = (select array_agg(distinct i) from unnest(itens || v_itens) i)
    where id = p.id returning * into p;
  return p;
end $$;

-- equipar o que já está equipado tira (menos o revólver, que volta ao de cano longo)
create function public.equipar(p_id text) returns public.perfis language plpgsql security definer set search_path = '' as $$
declare p public.perfis; tipo text := split_part(p_id, ':', 1); k text := split_part(p_id, ':', 2);
begin
  select * into p from public.perfis where id = auth.uid() for update;
  if not found then raise exception 'Entre na sua conta.'; end if;
  if p_id <> 'rev:cano_longo' and not (p_id = any(p.itens)) then raise exception 'Você não tem este item.'; end if;
  if tipo = 'hat' then p.chapeu := case when p.chapeu = k then null else k end;
  elsif tipo = 'rev' then p.revolver := case when p.revolver = k then 'cano_longo' else k end;
  elsif p_id = 'gear:coldre' then p.coldre := not p.coldre;
  elsif p_id = 'gear:bandoleira' then p.bandoleira := not p.bandoleira;
  else raise exception 'Este item não se equipa.'; end if;
  update public.perfis set chapeu = p.chapeu, revolver = p.revolver, coldre = p.coldre, bandoleira = p.bandoleira where id = p.id returning * into p;
  return p;
end $$;

create function public.escolher_personagem(p_personagem text) returns public.perfis language plpgsql security definer set search_path = '' as $$
declare p public.perfis;
begin
  if p_personagem is null or p_personagem not in ('cowboy','xerife','foradalei','cowgirl','jaqueta') then raise exception 'Personagem inexistente.'; end if;
  update public.perfis set personagem = p_personagem where id = auth.uid() returning * into p;
  if not found then raise exception 'Entre na sua conta.'; end if;
  return p;
end $$;

create function public.trocar_nick(p_nick text) returns public.perfis language plpgsql security definer set search_path = '' as $$
declare p public.perfis; n text := btrim(p_nick);
begin
  if n is null or n !~ '^[A-Za-zÀ-ÿ0-9_ .-]{3,16}$' then raise exception 'Use de 3 a 16 letras, números, espaço, _ . ou -'; end if;
  begin
    update public.perfis set nick = n where id = auth.uid() returning * into p;
  exception when unique_violation then raise exception 'Esse nick já está em uso.'; end;
  if p.id is null then raise exception 'Entre na sua conta.'; end if;
  return p;
end $$;

-- prêmio de fim de partida: conferido e limitado no servidor
create function public.premiar(p_colocacao int, p_abates int, p_modo text, p_jogadores int, p_segundos int)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare p public.perfis; v_xp int; v_moedas int; antes int; j int; a int; c int; s int;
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
  v_moedas := least(10 + a * 8 + case when c = 1 then 100 when c <= 3 then 50 when c <= 10 then 25 else 0 end, 200);
  update public.perfis set xp = xp + v_xp, moedas = moedas + v_moedas, ultimo_premio = now() where id = p.id returning * into p;
  return jsonb_build_object('xp', v_xp, 'moedas', v_moedas, 'nivelAntes', antes, 'nivelDepois', public.nivel_de(p.xp), 'perfil', to_jsonb(p));
end $$;

create function public.amigos() returns table (id uuid, nick text, xp int, personagem text, aceita boolean, recebido boolean, criado timestamptz)
language sql security definer stable set search_path = '' as $$
  select p.id, p.nick, p.xp, p.personagem, a.aceita, a.para = auth.uid(), a.criado
  from public.amizades a join public.perfis p on p.id = case when a.de = auth.uid() then a.para else a.de end
  where auth.uid() in (a.de, a.para) order by lower(p.nick)
$$;

create function public.pedir_amizade(p_nick text) returns text language plpgsql security definer set search_path = '' as $$
declare eu uuid := auth.uid(); outro uuid;
begin
  if not exists (select 1 from public.perfis where id = eu) then raise exception 'Entre na sua conta.'; end if;
  select id into outro from public.perfis where lower(nick) = lower(btrim(p_nick));
  if outro is null then raise exception 'Ninguém com esse nick.'; end if;
  if outro = eu then raise exception 'Esse é você.'; end if;
  update public.amizades set aceita = true where de = outro and para = eu;
  if found then return 'aceito'; end if;
  if exists (select 1 from public.amizades where de = eu and para = outro) then raise exception 'Pedido já enviado.'; end if;
  if (select count(*) from public.amizades where de = eu) >= 100 then raise exception 'Limite de amigos atingido.'; end if;
  insert into public.amizades (de, para) values (eu, outro);
  return 'enviado';
end $$;

create function public.responder_amizade(p_id uuid, p_aceita boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_aceita then update public.amizades set aceita = true where de = p_id and para = auth.uid();
  else delete from public.amizades where de = p_id and para = auth.uid() and not aceita; end if;
end $$;

create function public.remover_amigo(p_id uuid) returns void language sql security definer set search_path = '' as $$
  delete from public.amizades where (de = auth.uid() and para = p_id) or (para = auth.uid() and de = p_id)
$$;

create function public.convidar(p_id uuid, p_codigo text) returns void language plpgsql security definer set search_path = '' as $$
declare eu uuid := auth.uid(); n text;
begin
  select nick into n from public.perfis where id = eu;
  if n is null then raise exception 'Entre na sua conta.'; end if;
  if p_codigo is null or p_codigo !~ '^FARO-[A-Z0-9]{5}$' then raise exception 'Código de sala inválido.'; end if;
  if not exists (select 1 from public.amizades where aceita and ((de = eu and para = p_id) or (de = p_id and para = eu))) then raise exception 'Vocês não são amigos.'; end if;
  if exists (select 1 from public.convites where de = eu and para = p_id and criado > now() - interval '10 seconds') then raise exception 'Aguarde para convidar de novo.'; end if;
  delete from public.convites where de = eu and (para = p_id or criado < now() - interval '1 hour');
  insert into public.convites (de, para, nick, codigo) values (eu, p_id, n, p_codigo);
end $$;

revoke execute on all functions in schema public from public, anon;
revoke execute on function public.nivel_de(int) from authenticated;
grant execute on function public.comprar(text), public.equipar(text), public.escolher_personagem(text), public.trocar_nick(text),
  public.premiar(int,int,text,int,int), public.amigos(), public.pedir_amizade(text), public.responder_amizade(uuid,boolean),
  public.remover_amigo(uuid), public.convidar(uuid,text) to authenticated;
