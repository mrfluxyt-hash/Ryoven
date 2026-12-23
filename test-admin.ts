import * as admin from 'firebase-admin';
import { getFirestore } from 'firebase-admin/firestore';

admin.initializeApp({
  projectId: 'ai-studio-e33a2cea-2d44-44f4-86aa-ac1a6d5fba87'
});

async function run() {
  const db = getFirestore();
  const snapshot = await db.collection('admins').get();
  console.log('Admins count:', snapshot.size);
}
run().catch(console.error);
