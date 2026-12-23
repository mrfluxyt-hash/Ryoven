import fetch from 'node-fetch';
import 'dotenv/config';

async function run() {
  const url = process.env.VITE_SUPABASE_URL + '/auth/v1/user';
  // We can't actually run this without a valid access_token
}
run();
