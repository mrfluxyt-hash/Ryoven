import fetch from 'node-fetch';
import 'dotenv/config';

async function run() {
  const url = process.env.VITE_SUPABASE_URL + '/rest/v1/admin_roles?select=role';
  const res = await fetch(url, {
    headers: {
      apikey: process.env.VITE_SUPABASE_ANON_KEY
    }
  });
  console.log(res.status);
  console.log(await res.text());
}
run();
