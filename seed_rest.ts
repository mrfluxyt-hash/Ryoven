import config from './firebase-applet-config.json' assert { type: 'json' };

async function run() {
  const projectId = config.projectId;
  const databaseId = config.firestoreDatabaseId;
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/${databaseId}/documents/admin_emails/toanime83@gmail.com?key=${config.apiKey}`;

  console.log("URL:", url);

  const response = await fetch(url, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      fields: {
        role: { stringValue: 'super_admin' },
        updatedAt: { timestampValue: new Date().toISOString() }
      }
    })
  });

  console.log(response.status);
  console.log(await response.text());
}
run();
