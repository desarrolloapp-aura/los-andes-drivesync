const { onRequest } = require("firebase-functions/v2/https");
const admin = require("firebase-admin");

admin.initializeApp();

exports.driveWebhook = onRequest((req, res) => {
  const resourceState = req.headers['x-goog-resource-state'];
  
  if (resourceState === 'sync') {
    return res.status(200).send("Sync acknowledged");
  }

  const message = {
    notification: {
      title: 'Cambio en Drive detectado',
      body: 'Tus archivos se han modificado. La app se sincronizará.',
    },
    data: {
      triggerSync: 'true',
      resourceState: resourceState || 'unknown'
    },
    topic: 'driveSyncNotifications'
  };

  admin.messaging().send(message)
    .then(() => {
      res.status(200).send("Push sent");
    })
    .catch((error) => {
      console.error('Error sending message:', error);
      res.status(500).send("Error");
    });
});
