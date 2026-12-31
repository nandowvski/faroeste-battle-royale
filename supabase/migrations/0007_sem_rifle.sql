-- Versão 0.027: o rifle saiu do jogo. Contas novas da beta não recebem mais o rifle dourado; nas antigas o item só deixa de aparecer.
alter table public.perfis alter column itens set default '{pack:beta,rev:dourado,hat:pistoleiro-9,jaq:couro-9}'::text[];
