/**
 * Uso: npx tsx scripts/grant-admin.ts <email>
 * Dá o papel de operador da plataforma a uma conta já existente. Precisa de DATABASE_URL.
 */
import { existsSync } from "node:fs";
import path from "node:path";
import { Pool } from "pg";

const envFile = path.join(process.cwd(), ".env.local");
if (existsSync(envFile)) process.loadEnvFile(envFile);

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email) {
    console.error("Informe o e-mail: npx tsx scripts/grant-admin.ts <email>");
    process.exitCode = 1;
    return;
  }
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("DATABASE_URL não definida. Coloque a URL do banco no .env.local.");
    process.exitCode = 1;
    return;
  }

  const pool = new Pool({ connectionString: url, max: 1 });
  try {
    const result = await pool.query(`update "user" set role = 'admin' where email = $1`, [email]);
    if (result.rowCount === 0) {
      console.error(`Usuário não encontrado: ${email}. Crie a conta antes de dar o papel de admin.`);
      process.exitCode = 1;
      return;
    }
    console.log(`Pronto: ${email} agora é admin da plataforma.`);
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error("Falha ao conceder admin:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
