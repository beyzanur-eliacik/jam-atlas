import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { getEnv } from '../config/env.js';

export interface StoragePutResult {
  bucket: string;
  objectKey: string;
  publicUrl: string;
}

export interface StoragePrivatePutResult {
  bucket: string;
  objectKey: string;
}

export interface StorageAdapter {
  putPublicObject(params: {
    objectKey: string;
    body: Buffer;
    contentType: string;
  }): Promise<StoragePutResult>;
  putPrivateObject(params: {
    objectKey: string;
    body: Buffer;
    contentType: string;
  }): Promise<StoragePrivatePutResult>;
  createSignedDownloadUrl(params: {
    bucket: string;
    objectKey: string;
    expiresInSeconds: number;
    downloadFilename?: string;
  }): Promise<string>;
}

export class MinioStorageAdapter implements StorageAdapter {
  private readonly client: S3Client;
  private readonly publicBucket: string;
  private readonly privateBucket: string;
  private readonly publicBaseUrl: string;

  constructor() {
    const env = getEnv();
    this.publicBucket = env.S3_BUCKET_PUBLIC;
    this.privateBucket = env.S3_BUCKET_PRIVATE;
    this.publicBaseUrl = env.PUBLIC_STORAGE_BASE_URL.replace(/\/+$/, '');
    this.client = new S3Client({
      region: env.S3_REGION,
      endpoint: env.S3_ENDPOINT,
      forcePathStyle: true,
      credentials: {
        accessKeyId: env.S3_ACCESS_KEY,
        secretAccessKey: env.S3_SECRET_KEY,
      },
    });
  }

  async putPublicObject(params: {
    objectKey: string;
    body: Buffer;
    contentType: string;
  }): Promise<StoragePutResult> {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.publicBucket,
        Key: params.objectKey,
        Body: params.body,
        ContentType: params.contentType,
        CacheControl: 'public, max-age=31536000, immutable',
      }),
    );

    return {
      bucket: this.publicBucket,
      objectKey: params.objectKey,
      publicUrl: `${this.publicBaseUrl}/${params.objectKey}`,
    };
  }

  async putPrivateObject(params: {
    objectKey: string;
    body: Buffer;
    contentType: string;
  }): Promise<StoragePrivatePutResult> {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.privateBucket,
        Key: params.objectKey,
        Body: params.body,
        ContentType: params.contentType,
        CacheControl: 'private, no-store',
      }),
    );

    return {
      bucket: this.privateBucket,
      objectKey: params.objectKey,
    };
  }

  async createSignedDownloadUrl(params: {
    bucket: string;
    objectKey: string;
    expiresInSeconds: number;
    downloadFilename?: string;
  }): Promise<string> {
    const safeName = params.downloadFilename?.replace(/[^a-zA-Z0-9._-]/g, '_') || 'transcript.pdf';
    const command = new GetObjectCommand({
      Bucket: params.bucket,
      Key: params.objectKey,
      ResponseContentDisposition: `attachment; filename="${safeName}"`,
    });
    return getSignedUrl(this.client, command, { expiresIn: params.expiresInSeconds });
  }
}

let activeStorageAdapter: StorageAdapter | null = null;

export function getStorageAdapter(): StorageAdapter {
  if (!activeStorageAdapter) {
    activeStorageAdapter = new MinioStorageAdapter();
  }
  return activeStorageAdapter;
}

export function setStorageAdapterForTests(adapter: StorageAdapter | null): void {
  activeStorageAdapter = adapter;
}
