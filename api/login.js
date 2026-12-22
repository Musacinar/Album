import { cookie, same } from '../lib/auth.js';
export default async function handler(req, res) {
  if (req.method === 'DELETE') { res.setHeader('Set-Cookie', cookie(0)); return res.status(204).end(); }
  if (req.method !== 'POST') return res.status(405).end();
  const { username, password } = req.body || {};
  const { ADMIN_USERNAME: u, ADMIN_PASSWORD: p } = process.env;
  if (!(u && p && same(username, u) && same(password, p))) {
    await new Promise(r => setTimeout(r, 1500));
    return res.status(401).end();
  }
  res.setHeader('Set-Cookie', cookie(7 * 86400));
  res.status(204).end();
}
