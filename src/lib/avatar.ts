import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

export async function uploadAvatar(
  sub: string,
  data: Buffer,
  contentType: string,
): Promise<string> {
  const endpoint = process.env.S3_ENDPOINT;
  const region = process.env.S3_REGION ?? "us-east-1";
  const accessKeyId = process.env.S3_ACCESS_KEY_ID;
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY;
  const bucket = process.env.S3_BUCKET;
  const publicBase = process.env.S3_PUBLIC_URL_BASE;
  const prefix = process.env.S3_AVATAR_KEY_PREFIX ?? "avatar";

  if (
    !endpoint ||
    !accessKeyId ||
    !secretAccessKey ||
    !bucket ||
    !publicBase
  ) {
    throw new Error("S3 is not configured");
  }

  const key = `${prefix.replace(/^\/+|\/+$/g, "")}/${encodeURIComponent(sub)}`;

  const client = new S3Client({
    region,
    endpoint,
    forcePathStyle: true,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: data,
      ContentType: contentType,
    }),
  );

  return `${publicBase.replace(/\/+$/, "")}/${key}`;
}