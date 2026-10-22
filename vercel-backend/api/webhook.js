const admin = require("firebase-admin");

// Inicializa Firebase Admin usando la variable de entorno de Vercel
if (!admin.apps.length) {
  try {
    const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });
  } catch (error) {
    console.error("Error al inicializar Firebase Admin:", error);
    // Si falla (ej: variable de entorno no configurada), Firebase no funcionará.
  }
}

export default async function handler(req, res) {
  // Los webhooks de Google Drive pueden enviar GET, POST, etc. 
  // Normalmente es POST o para la validación inicial, pero siempre es bueno soportarlo.
  if (req.method !== 'POST') {
    return res.status(200).send("Aura DriveSync Webhook is alive!");
  }

  const resourceState = req.headers['x-goog-resource-state'];
  console.log('Received webhook with state:', resourceState);
  
  // Ignorar el mensaje inicial de sincronización para no enviar notificación de bienvenida
  if (resourceState === 'sync') {
    return res.status(200).send("Sync ignored");
  }

  const message = {
    android: {
      priority: 'high',
      collapseKey: 'drive_sync_update'
    },
    data: {
      triggerSync: 'true',
      resourceState: resourceState || 'unknown'
    },
    topic: 'driveSyncNotifications'
  };

  try {
    await admin.messaging().send(message);
    res.status(200).send("Push sent successfully via Vercel");
  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).send("Error sending push notification");
  }
}
