# Albüm
1. Cloudflare R2: private bucket oluştur; "Object Read & Write" yetkili API token al.
2. Bucket > Settings > CORS:
```json
[{"AllowedOrigins":["https://PROJEN.vercel.app","http://localhost:3000"],"AllowedMethods":["GET","PUT"],"AllowedHeaders":["content-type"]}]
```
3. Vercel'e projeyi yükle (Framework: Other). `.env.example` içindeki değişkenleri Environment Variables'a gir, sonra Redeploy yap.
4. Yerelde: `.env.example` dosyasını `.env` olarak kopyala, `npm install`, `npx vercel dev`.
