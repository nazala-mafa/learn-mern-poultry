# Deployment (Docker + Traefik)

Push ke `main` atau `staging` akan mem-build image, mem-push ke GHCR, lalu men-deploy ke VPS lewat `.github/workflows/staging.yml`.

## 1. GitHub: Settings → Secrets and variables → Actions

Tab **Secrets**:

| Key | Contoh value | Keterangan |
|---|---|---|
| `VPS_HOST` | `203.0.113.10` | IP atau hostname VPS |
| `VPS_USER` | `deploy` | User SSH, harus bisa menjalankan `docker` |
| `VPS_PORT` | `22` | Port SSH |
| `VPS_SSH_KEY` | isi file private key | Seluruh isi, termasuk baris `BEGIN` dan `END` |

Tab **Variables** (boleh juga disimpan sebagai secret):

| Key | Contoh value | Keterangan |
|---|---|---|
| `APP_DOMAIN` | `poultry.example.com` | DNS harus mengarah ke VPS |

`GITHUB_TOKEN` otomatis tersedia, tidak perlu dibuat.

Membuat SSH key khusus deploy:

```bash
ssh-keygen -t ed25519 -f deploy_key -N "" -C github-deploy
ssh-copy-id -i deploy_key.pub -p 22 deploy@203.0.113.10
# isi file deploy_key -> secret VPS_SSH_KEY, lalu hapus file lokalnya
```

## 2. VPS: `/opt/docker/mern-poultry/.env`

```bash
sudo mkdir -p /opt/docker/mern-poultry/uploads
sudo nano /opt/docker/mern-poultry/.env
sudo chmod 600 /opt/docker/mern-poultry/.env
```

**Jangan pakai tanda kutip.** `docker run --env-file` membaca kutip sebagai bagian dari value.

```env
NODE_ENV=production
PORT=4000
CORS_ORIGIN=https://poultry.example.com

DATABASE_URL=mysql://poultry:GANTI_PASSWORD@mariadb:3306/learn_mern_poultry
DATABASE_HOST=mariadb
DATABASE_PORT=3306
DATABASE_USER=poultry
DATABASE_PASSWORD=GANTI_PASSWORD
DATABASE_NAME=learn_mern_poultry
SPMS_DATABASE_NAME=md25_spms

# openssl rand -hex 32
SESSION_SECRET=GANTI_DENGAN_HASIL_OPENSSL

UPLOAD_MAX_SIZE_MB=5
```

- `DATABASE_HOST` adalah nama container database (di sini `mariadb`) yang terjangkau dari network `traefik`. `localhost` tidak bisa dipakai.
- Karakter khusus pada password di `DATABASE_URL` harus di-URL-encode.
- `UPLOAD_DIR` dan `WEB_DIR` sudah diatur di image, jangan diisi.
- Variabel `VITE_*` tidak diperlukan di VPS.

## 3. Prasyarat VPS

- Docker, network `traefik`, dan Traefik dengan entrypoint `web`, `websecure` serta certresolver `letsencrypt`.
- Database sudah dibuat. Migrasi dan sinkron role/permission jalan otomatis saat container start.

## 4. Membuat admin pertama

```bash
docker exec -e ADMIN_EMAIL=you@example.com -e ADMIN_PASSWORD='minimal-8-karakter' mern-poultry node dist/db/create-admin.js
```
