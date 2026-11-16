import "server-only";
import {
  CreateBucketCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadBucketCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { env } from "@/lib/env";

const s3 = new S3Client({
  endpoint: env.S3_ENDPOINT,
  region: env.S3_REGION,
  forcePathStyle: true, // MinIO serves buckets by path, not by subdomain.
  credentials: { accessKeyId: env.S3_ACCESS_KEY, secretAccessKey: env.S3_SECRET_KEY },
});

let bucketReady: Promise<void> | null = null;

function ensureBucket() {
  bucketReady ??= (async () => {
    try {
      await s3.send(new HeadBucketCommand({ Bucket: env.S3_BUCKET }));
    } catch {
      await s3.send(new CreateBucketCommand({ Bucket: env.S3_BUCKET }));
    }
  })().catch((err) => {
    bucketReady = null;
    throw err;
  });
  return bucketReady;
}

export async function putFile(key: string, body: Buffer, contentType: string) {
  await ensureBucket();
  await s3.send(new PutObjectCommand({ Bucket: env.S3_BUCKET, Key: key, Body: body, ContentType: contentType }));
}

export async function getFile(key: string) {
  await ensureBucket();
  const res = await s3.send(new GetObjectCommand({ Bucket: env.S3_BUCKET, Key: key }));
  return { body: res.Body, contentType: res.ContentType ?? "application/octet-stream", length: res.ContentLength };
}

export async function getFileBuffer(key: string) {
  const { body, contentType } = await getFile(key);
  if (!body) throw new Error("File kosong");
  return { buffer: Buffer.from(await body.transformToByteArray()), contentType };
}

export async function deleteFiles(keys: string[]) {
  const objects = keys.filter(Boolean).map((Key) => ({ Key }));
  if (!objects.length) return;
  await ensureBucket();
  // DeleteObjects accepts at most 1000 keys per request.
  for (let i = 0; i < objects.length; i += 1000) {
    await s3.send(new DeleteObjectsCommand({ Bucket: env.S3_BUCKET, Delete: { Objects: objects.slice(i, i + 1000) } }));
  }
}

export async function listFiles() {
  await ensureBucket();
  const files: { key: string; lastModified: Date }[] = [];
  let token: string | undefined;
  do {
    const page = await s3.send(new ListObjectsV2Command({ Bucket: env.S3_BUCKET, ContinuationToken: token }));
    for (const o of page.Contents ?? []) if (o.Key && o.LastModified) files.push({ key: o.Key, lastModified: o.LastModified });
    token = page.IsTruncated ? page.NextContinuationToken : undefined;
  } while (token);
  return files;
}

export const fileUrl = (key: string | null | undefined) => (key ? `/api/files/${key}` : null);
