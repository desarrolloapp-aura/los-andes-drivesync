const admin = require("firebase-admin");
const { initAdmin, secretsMatch, channelRef } = require("../lib/channels");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(200).send("Aura DriveSync Webhook is alive!");
  }

  const resourceState = req.headers["x-goog-resource-state"];
  if (resourceState === "sync") {
    return res.status(200).send("Sync ignored");
  }

  const channelId = req.headers["x-goog-channel-id"];
  const channelToken = req.headers["x-goog-channel-token"];
  if (!channelId || !channelToken) {
    return res.status(200).send("Ignored");
  }

  try {
    initAdmin();
    const current = await channelRef(channelId).get();
    if (!current.exists || !secretsMatch(current.get("secretHash"), channelToken)) {
      return res.status(200).send("Ignored");
    }

    await admin.messaging().send({
      token: current.get("fcmToken"),
      android: {
        priority: "high",
        collapseKey: "drive_sync_update",
      },
      data: {
        triggerSync: "true",
      },
    });
    return res.status(200).send("Push sent");
  } catch (error) {
    console.error("Error al enviar el aviso");
    return res.status(500).send("Error");
  }
}
