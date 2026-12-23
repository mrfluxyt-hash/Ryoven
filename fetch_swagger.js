import fetch from 'node-fetch';
import 'dotenv/config';

async function run() {
  const url = process.env.VITE_SUPABASE_URL + '/rest/v1/?apikey=' + process.env.VITE_SUPABASE_ANON_KEY;
  const res = await fetch(url);
  const data = await res.text();
  console.log(data.slice(0, 500));
}
run();
