import fetch from 'node-fetch';
import 'dotenv/config';

async function run() {
  const url = process.env.VITE_SUPABASE_URL + '/rest/v1/rpc/get_admin_role';
  const res = await fetch(url, {
    method: 'POST',
    headers: { apikey: process.env.VITE_SUPABASE_ANON_KEY }
  });
  console.log('get_admin_role:', res.status);

  const url2 = process.env.VITE_SUPABASE_URL + '/rest/v1/rpc/get_my_role';
  const res2 = await fetch(url2, {
    method: 'POST',
    headers: { apikey: process.env.VITE_SUPABASE_ANON_KEY }
  });
  console.log('get_my_role:', res2.status);
}
run();
