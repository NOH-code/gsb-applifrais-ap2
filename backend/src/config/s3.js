// Le client S3 (guide 7.5). Générique : AWS si S3_ENDPOINT est vide,
// Cloudflare R2 / Scaleway / MinIO s'il est rempli. On ne change que le .env.
const { S3Client } = require("@aws-sdk/client-s3");

const s3 = new S3Client({
  region: process.env.S3_REGION,
  endpoint: process.env.S3_ENDPOINT || undefined, // vide = AWS ; rempli = R2/MinIO
  credentials: { accessKeyId: process.env.S3_KEY, secretAccessKey: process.env.S3_SECRET },
  forcePathStyle: !!process.env.S3_ENDPOINT,
});

module.exports = s3;
