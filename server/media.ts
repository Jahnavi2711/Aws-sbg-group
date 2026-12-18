import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import type { MediaItem } from "./types.js";

const UPLOADS_DIR = path.join(process.cwd(), "server", "uploads");
let s3Client: S3Client | null = null;

function getS3Client(): S3Client {
  if (!s3Client) {
    s3Client = new S3Client({
      region: process.env.AWS_REGION || "ap-south-1",
    });
  }
  return s3Client;
}

function isS3Mode(): boolean {
  return process.env.MEDIA_PROVIDER === "s3" && Boolean(process.env.S3_MEDIA_BUCKET);
}

export async function saveUploadedMedia(
  file: Express.Multer.File,
  uploadedBy: string
): Promise<MediaItem> {
  const ext = path.extname(file.originalname).toLowerCase() || ".png";
  const safeBase = path
    .basename(file.originalname, ext)
    .replace(/[^a-zA-Z0-9_-]/g, "-")
    .slice(0, 40);
  const uniqueName = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}-${safeBase}${ext}`;

  if (isS3Mode()) {
    const bucket = process.env.S3_MEDIA_BUCKET!;
    const key = `media/${uniqueName}`;
    await getS3Client().send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype,
        CacheControl: "public, max-age=31536000, immutable",
      })
    );

    const cdnDomain = process.env.CLOUDFRONT_DOMAIN?.replace(/\/+$/, "");
    const region = process.env.AWS_REGION || "ap-south-1";
    const url = cdnDomain
      ? `https://${cdnDomain}/${key}`
      : `https://${bucket}.s3.${region}.amazonaws.com/${key}`;

    return {
      id: `media-${crypto.randomUUID()}`,
      filename: uniqueName,
      url,
      mimeType: file.mimetype,
      sizeBytes: file.size,
      uploadedAt: new Date().toISOString(),
      uploadedBy,
    };
  }

  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOADS_DIR, uniqueName), file.buffer);

  return {
    id: `media-${crypto.randomUUID()}`,
    filename: uniqueName,
    url: `/uploads/${uniqueName}`,
    mimeType: file.mimetype,
    sizeBytes: file.size,
    uploadedAt: new Date().toISOString(),
    uploadedBy,
  };
}

export async function deleteUploadedMedia(item: MediaItem): Promise<void> {
  if (item.uploadedBy === "system-seed") return;

  if (isS3Mode() && item.url.includes("/media/")) {
    const bucket = process.env.S3_MEDIA_BUCKET!;
    await getS3Client().send(
      new DeleteObjectCommand({
        Bucket: bucket,
        Key: `media/${item.filename}`,
      })
    );
    return;
  }

  if (item.url.startsWith("/uploads/")) {
    await fs.unlink(path.join(UPLOADS_DIR, item.filename)).catch(() => undefined);
  }
}
