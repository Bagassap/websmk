// Membuat akun admin baru atau mereset password akun yang sudah ada di D1.
//
//   npm run admin:buat -- admin                  di D1 lokal
//   npm run admin:buat -- admin --remote         di Cloudflare sungguhan
//
// Password acak ditampilkan sekali di layar dan wajib diganti saat login pertama.
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { hashPassword } from '../lib/password';

const args = process.argv.slice(2);
const remote = args.includes('--remote');
const username = args.find((a) => !a.startsWith('--')) || 'admin';
if (!/^[a-z0-9._-]{3,40}$/i.test(username)) {
  console.error('Username hanya boleh huruf, angka, titik, garis bawah, dan strip (3-40 karakter).');
  process.exit(1);
}

(async () => {
  const password = crypto.randomBytes(12).toString('base64url');
  const hash = await hashPassword(password);
  const sql = `INSERT INTO users (username, name, password_hash, must_change_password) VALUES ('${username}', 'Administrator', '${hash}', 1)
    ON CONFLICT (username) DO UPDATE SET password_hash = excluded.password_hash, must_change_password = 1;
    DELETE FROM admin_sessions WHERE user_id = (SELECT id FROM users WHERE username = '${username}');
    DELETE FROM login_attempts;`;
  const cmd = `npx wrangler d1 execute smk-limpung ${remote ? '--remote' : '--local'} --yes --command ${JSON.stringify(sql.replace(/\s+/g, ' '))}`;
  const r = spawnSync(cmd, { stdio: ['inherit', 'ignore', 'inherit'], shell: true, env: { ...process.env, WRANGLER_HIDE_BANNER: 'true' } });
  if (r.status !== 0) process.exit(1);
  console.log(`\nAkun admin siap (${remote ? 'Cloudflare' : 'lokal'}).\n  Username: ${username}\n  Password: ${password}\nPassword wajib diganti setelah login.`);
})();
