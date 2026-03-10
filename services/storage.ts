import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { env } from "@/utils/env";

export const r2Client = new S3Client({
  region: "auto",
  endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: env.R2_ACCESS_KEY_ID,
    secretAccessKey: env.R2_SECRET_ACCESS_KEY
  }
});

export async function uploadPublicFile(key: string, body: Buffer | Uint8Array | Blob, contentType: string) {
  await r2Client.send(
    new PutObjectCommand({
      Bucket: env.R2_BUCKET,
      Key: key,
      Body: body,
      ContentType: contentType
    })
  );

  return `${env.R2_PUBLIC_URL}/${key}`;
}
