require('dotenv').config();

const required = ['DATABASE_URL', 'SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY'];

for (const key of required) {
  if (!process.env[key]) {
    console.error(`Missing required environment variable: ${key}`);
    process.exit(1);
  }
}

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 4000,
  clientOrigins: [
    ...new Set([
      'http://localhost:5173',
      'https://campus00life.netlify.app',
      ...(process.env.CLIENT_ORIGINS || '').split(','),
    ].map((origin) => origin.trim().replace(/\/+$/, '')).filter(Boolean)),
  ],
  supabaseUrl: process.env.SUPABASE_URL,
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
};