import { S3Client, ListObjectsV2Command, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { loggedIn } from '../lib/auth.js';

const Bucket = process.env.R2_BUCKET_NAME;
const s3 = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: { accessKeyId: process.env.R2_ACCESS_KEY_ID, secretAccessKey: process.env.R2_SECRET_ACCESS_KEY },
  requestChecksumCalculation: 'WHEN_REQUIRED',
});
const url = cmd => getSignedUrl(s3, cmd, { expiresIn: 3600 });
const get = (Key, extra) => url(new GetObjectCommand({ Bucket, Key, ...extra }));
const all = async () => {
  const out = []; let ContinuationToken;
  do {
    const r = await s3.send(new ListObjectsV2Command({ Bucket, ContinuationToken }));
    out.push(...(r.Contents || [])); ContinuationToken = r.NextContinuationToken;
  } while (ContinuationToken);
  return out;
};

export default async function handler(req, res) {
  if (!loggedIn(req)) return res.status(401).end();
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') {
    const items = await all();
    const keys = new Set(items.map(o => o.Key));
    const photos = items.filter(o => o.Key.startsWith('photos/')).sort((a, b) => b.LastModified - a.LastModified);
    return res.json(await Promise.all(photos.map(async o => {
      const id = o.Key.slice(7), name = id.replace(/^\d+-[a-z0-9]+-/, '');
      const src = await get(o.Key);
      return { id, name, size: o.Size, src,
        thumb: keys.has('thumbs/' + id) ? await get('thumbs/' + id) : src,
        download: await get(o.Key, { ResponseContentDisposition: `attachment; filename*=UTF-8''${encodeURIComponent(name)}` }) };
    })));
  }
  if (req.method === 'POST') {
    const { name, type, size, thumbSize } = req.body || {};
    if (!/^image\/(jpeg|png|webp|gif)$/.test(type) || !(size > 0) || !(thumbSize > 0))
      return res.status(400).json({ error: 'Desteklenmeyen dosya' });
    const used = (await all()).reduce((t, o) => t + o.Size, 0);
    if (used + size + thumbSize > 9.5e9) return res.status(413).json({ error: '10 GB sınırına ulaşıldı' });
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${String(name).replace(/[\/\\]/g, '_').slice(-100)}`;
    const put = (Key, ContentType, ContentLength) => url(new PutObjectCommand({ Bucket, Key, ContentType, ContentLength }));
    return res.json({ photo: await put('photos/' + id, type, size), thumb: await put('thumbs/' + id, 'image/jpeg', thumbSize) });
  }
  if (req.method === 'DELETE') {
    const id = String(req.query.id || '');
    if (!id) return res.status(400).end();
    for (const p of ['photos/', 'thumbs/']) await s3.send(new DeleteObjectCommand({ Bucket, Key: p + id }));
    return res.status(204).end();
  }
  res.status(405).end();
}
