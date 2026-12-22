import crypto from 'node:crypto';
const sign = v => {
  const { SESSION_SECRET: s, ADMIN_PASSWORD: p } = process.env;
  if (!s || !p) throw new Error('.env eksik');
  return crypto.createHmac('sha256', s + p).update(v).digest('hex');
};
export const same = (a = '', b = '') => {
  const h = x => crypto.createHash('sha256').update(String(x)).digest();
  return crypto.timingSafeEqual(h(a), h(b));
};
export const cookie = age => {
  const exp = String(Date.now() + age * 1000);
  return `s=${age ? exp + '.' + sign(exp) : ''}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${age}`;
};
export const loggedIn = req => {
  const [exp, mac] = (/(?:^|; )s=([^;]+)/.exec(req.headers.cookie || '')?.[1] || '').split('.');
  return !!mac && Number(exp) > Date.now() && same(mac, sign(exp));
};
