import * as admin from 'firebase-admin';
import { getAuth } from 'firebase-admin/auth';
const app = admin.initializeApp({
  projectId: 'ai-studio-e33a2cea-2d44-44f4-86aa-ac1a6d5fba87'
});
async function run() {
  const user = await getAuth(app).getUserByEmail('toanime83@gmail.com');
  console.log('User:', user.uid);
}
run().catch(console.error);
