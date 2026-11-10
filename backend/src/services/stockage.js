// Le service de stockage (guide 7.5) : déposer un reçu, fabriquer un lien signé.
const crypto = require("crypto");
const { PutObjectCommand, GetObjectCommand } = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
const s3 = require("../config/s3");

const EXTENSIONS = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

// dépose le fichier sous une clé unique et renvoie la CLÉ (c'est elle qu'on range sur la fiche)
async function televerser(buffer, contentType) {
  const cle = `justificatifs/${crypto.randomUUID()}.${EXTENSIONS[contentType] || "jpg"}`;
  await s3.send(new PutObjectCommand({
    Bucket: process.env.S3_BUCKET, Key: cle,
    Body: buffer, ContentType: contentType,
  }));
  return cle;
}

// lien signé valable 5 min : le bucket reste privé, mais le lien marche le temps d'afficher le reçu
async function lienTemporaire(cle) {
  return getSignedUrl(s3, new GetObjectCommand({ Bucket: process.env.S3_BUCKET, Key: cle }),
    { expiresIn: 300 });
}

module.exports = { televerser, lienTemporaire };
