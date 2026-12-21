// Mencatat foto yang ada di public/foto agar komponen tahu foto mana yang tersedia.
// Dijalankan otomatis sebelum build dan typecheck. Hasilnya lib/foto.generated.ts.
import fs from 'node:fs';
import path from 'node:path';

const dir = path.join(process.cwd(), 'public', 'foto');
const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /\.(webp|jpe?g|png)$/i.test(f)).sort() : [];
fs.writeFileSync(
  path.join(process.cwd(), 'lib', 'foto.generated.ts'),
  `// Dibuat oleh scripts/foto-manifest.ts. Jangan diubah manual.\nexport const FOTO_FILES: readonly string[] = ${JSON.stringify(files, null, 2)};\n`,
);
console.log(`Foto tersedia: ${files.length}`);
