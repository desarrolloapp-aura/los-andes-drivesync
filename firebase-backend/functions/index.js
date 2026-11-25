const crypto = require("crypto");
const { onRequest } = require("firebase-functions/v2/https");
const admin = require("firebase-admin");

admin.initializeApp();

function secretsMatch(storedHash, secret) {
  if (typeof storedHash !== "string" || typeof secret !== "string") return false;
  const incoming = crypto.createHash("sha256").update(secret, "utf8").digest("hex");
  const left = Buffer.from(storedHash, "utf8");
  const right = Buffer.from(incoming, "utf8");
  if (left.length !== right.length) return false;
  return crypto.timingSafeEqual(left, right);
}

exports.driveWebhook = onRequest(async (req, res) => {
  const resourceState = req.headers["x-goog-resource-state"];
  if (resourceState === "sync") {
    return res.status(200).send("Sync acknowledged");
  }

  const channelId = req.headers["x-goog-channel-id"];
  const channelToken = req.headers["x-goog-channel-token"];
  if (!channelId || !channelToken) {
    return res.status(200).send("Ignored");
  }

  try {
    const current = await admin.firestore().collection("driveChannels").doc(channelId).get();
    if (!current.exists || !secretsMatch(current.get("secretHash"), channelToken)) {
      return res.status(200).send("Ignored");
    }

    await admin.messaging().send({
      token: current.get("fcmToken"),
      android: { priority: "high" },
      data: { triggerSync: "true" },
    });
    return res.status(200).send("Push sent");
  } catch (error) {
    console.error("Error al enviar el aviso");
    return res.status(500).send("Error");
  }
});
