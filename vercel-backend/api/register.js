const { initAdmin, hashSecret, secretsMatch, channelRef, googleAccount, validRegistration } = require("../lib/channels");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).send("Metodo no permitido");
  }

  try {
    initAdmin();
  } catch (error) {
    console.error("No se pudo iniciar Firebase");
    return res.status(500).send("Servicio no disponible");
  }

  const account = await googleAccount(req.headers.authorization);
  if (!account) {
    return res.status(401).send("Sesion no valida");
  }

  const body = req.body || {};
  if (!validRegistration(body)) {
    return res.status(400).send("Datos incompletos");
  }

  const ref = channelRef(body.channelId);

  if (body.action === "delete") {
    const current = await ref.get();
    if (current.exists && secretsMatch(current.get("secretHash"), body.secret)) {
      await ref.delete();
    }
    return res.status(200).send("ok");
  }

  await ref.set({
    secretHash: hashSecret(body.secret),
    fcmToken: body.fcmToken,
    folderId: body.folderId,
    account,
    updatedAt: Date.now(),
  });

  return res.status(200).send("ok");
}
