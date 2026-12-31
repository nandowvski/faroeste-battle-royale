// Entrar e criar conta por nome de login. O e-mail nunca sai do servidor.
import { createClient } from 'npm:@supabase/supabase-js@2';
const URL_ = Deno.env.get('SUPABASE_URL')!, ANON = Deno.env.get('SUPABASE_ANON_KEY')!, SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const semSessao = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(URL_, SERVICE, semSessao);
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type', 'access-control-allow-methods': 'POST, OPTIONS' };
const res = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, 'content-type': 'application/json' } });
const erro = (e: string) => res({ erro: e });
const ERRADO = 'Login ou senha incorretos.';
const LOGIN = /^[a-z0-9_.]{3,16}$/, EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

async function limite(chave: string, max: number, minutos: number) {
  const desde = new Date(Date.now() - minutos * 60000).toISOString();
  const { count } = await admin.from('tentativas').select('*', { count: 'exact', head: true }).eq('chave', chave).gte('criado', desde);
  return (count ?? 0) >= max;
}
const marcar = (chave: string) => admin.from('tentativas').insert({ chave });
async function emailDe(login: string): Promise<string | null> {
  const { data } = await admin.from('perfis').select('id').eq('login', login).maybeSingle();
  if (!data) return null;
  const { data: u } = await admin.auth.admin.getUserById(data.id);
  return u.user?.email ?? null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return res({ erro: 'Método inválido.' }, 405);
  try {
    const b = await req.json(), ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || '?';
    const login = String(b.login ?? '').trim().toLowerCase(), senha = String(b.senha ?? '');
    const anon = createClient(URL_, ANON, semSessao);

    if (b.acao === 'entrar') {
      if (!LOGIN.test(login) || senha.length < 6 || senha.length > 72) return erro(ERRADO);
      const chave = `entrar:${login}:${ip}`;
      if (await limite(chave, 10, 10) || await limite(`ip:${ip}`, 40, 10)) return erro('Muitas tentativas. Espere alguns minutos.');
      // login inexistente também passa pelo Auth, para a resposta não denunciar qual dos dois errou
      const { data, error } = await anon.auth.signInWithPassword({ email: (await emailDe(login)) ?? `${crypto.randomUUID()}@invalido.local`, password: senha });
      if (error || !data.session) { await marcar(chave); await marcar(`ip:${ip}`); return erro(ERRADO); }
      return res({ sessao: { access_token: data.session.access_token, refresh_token: data.session.refresh_token } });
    }

    if (b.acao === 'criar') {
      const email = String(b.email ?? '').trim().toLowerCase();
      if (!LOGIN.test(login)) return erro('Login: 3 a 16 letras, números, _ ou ponto.');
      if (!EMAIL.test(email) || email.length > 120) return erro('E-mail inválido.');
      if (senha.length < 6 || senha.length > 72) return erro('A senha precisa de 6 a 72 caracteres.');
      if (await limite(`criar:${ip}`, 5, 60)) return erro('Muitas contas criadas daqui. Tente mais tarde.');
      const { data: ja } = await admin.from('perfis').select('id').eq('login', login).maybeSingle();
      if (ja) return erro('Esse login já existe.');
      const { data, error } = await admin.auth.admin.createUser({ email, password: senha, email_confirm: true });
      if (error || !data.user) return erro('Não foi possível criar a conta com esses dados.');
      let { error: e2 } = await admin.from('perfis').insert({ id: data.user.id, login, nick: login });
      if (e2) ({ error: e2 } = await admin.from('perfis').insert({ id: data.user.id, login, nick: `${login.slice(0, 11)}_${Math.floor(Math.random() * 9000 + 1000)}` }));
      if (e2) { await admin.auth.admin.deleteUser(data.user.id); return erro('Esse login já existe.'); }
      await marcar(`criar:${ip}`);
      const s = await anon.auth.signInWithPassword({ email, password: senha });
      return res({ sessao: s.data.session && { access_token: s.data.session.access_token, refresh_token: s.data.session.refresh_token } });
    }

    if (b.acao === 'esqueci') {
      if (!LOGIN.test(login)) return res({ ok: true });
      if (await limite(`esqueci:${ip}`, 5, 60)) return res({ ok: true });
      await marcar(`esqueci:${ip}`);
      const email = await emailDe(login);
      const volta = typeof b.volta === 'string' && /^https?:\/\//.test(b.volta) ? b.volta : undefined;
      if (email) await anon.auth.resetPasswordForEmail(email, { redirectTo: volta });
      return res({ ok: true });
    }
    return erro('Ação inválida.');
  } catch {
    return res({ erro: 'Não foi possível concluir. Tente de novo.' }, 400);
  }
});
