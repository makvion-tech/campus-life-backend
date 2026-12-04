const { createClient } = require('@supabase/supabase-js');
const env = require('./environment');

// Server-side only. Never expose this key to the frontend.
const supabaseAdmin = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

module.exports = supabaseAdmin;