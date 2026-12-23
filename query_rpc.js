import fetch from 'node-fetch';
import 'dotenv/config';

async function run() {
  const url = process.env.VITE_SUPABASE_URL + '/rest/v1/rpc/is_super_admin';
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      apikey: process.env.VITE_SUPABASE_ANON_KEY
    }
  });
  console.log(res.status);
  console.log(await res.text());
}
run();
