const crypto = require("crypto");
const admin = require("firebase-admin");

const ALLOWED_CLIENT_IDS = new Set([
  "1018432977109-2alvtrvllbtr8j708caq5il4fln50ccf.apps.googleusercontent.com",
  "1018432977109-3rpgf86ktstjvjr5l9litpjhsvn241ti.apps.googleusercontent.com",
]);

const CHANNEL_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function initAdmin() {
  if (!admin.apps.length) {
    const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
  }
}

function hashSecret(secret) {
  return crypto.createHash("sha256").update(secret, "utf8").digest("hex");
}

function secretsMatch(storedHash, secret) {
  if (typeof storedHash !== "string" || typeof secret !== "string") return false;
  const incoming = hashSecret(secret);
  const left = Buffer.from(storedHash, "utf8");
  const right = Buffer.from(incoming, "utf8");
  if (left.length !== right.length) return false;
  return crypto.timingSafeEqual(left, right);
}

function channelRef(channelId) {
  return admin.firestore().collection("driveChannels").doc(channelId);
}

async function googleAccount(authorization) {
  const match = /^Bearer\s+(\S+)$/.exec(authorization || "");
  if (!match) return null;
  const response = await fetch(
    "https://oauth2.googleapis.com/tokeninfo?access_token=" + encodeURIComponent(match[1])
  );
  if (!response.ok) return null;
  const info = await response.json();
  const clientId = info.aud || info.azp;
  if (!ALLOWED_CLIENT_IDS.has(clientId) || !info.sub) return null;
  const expiresAt = Number(info.exp || 0);
  if (expiresAt && expiresAt * 1000 < Date.now()) return null;
  return info.sub;
}

function validRegistration(body) {
  if (!body || typeof body !== "object") return false;
  if (!CHANNEL_ID.test(body.channelId || "")) return false;
  if (typeof body.secret !== "string" || body.secret.length < 32 || body.secret.length > 128) return false;
  if (typeof body.fcmToken !== "string" || body.fcmToken.length < 20 || body.fcmToken.length > 4096) return false;
  if (typeof body.folderId !== "string" || body.folderId.length < 5 || body.folderId.length > 200) return false;
  return true;
}

module.exports = {
  initAdmin,
  hashSecret,
  secretsMatch,
  channelRef,
  googleAccount,
  validRegistration,
};
