import { BlobServiceClient, BlobSASPermissions } from "@azure/storage-blob";

const containerName = process.env.AZURE_STORAGE_CONTAINER;

if (!containerName) {
  throw new Error("AZURE_STORAGE_CONTAINER is not set");
}

// Credential acquisition lives here and nowhere else. Today this reads a
// connection string; moving onto Azure infrastructure later means swapping
// this one function to DefaultAzureCredential with a Managed Identity and
// deleting AZURE_STORAGE_CONNECTION_STRING. Nothing else in the codebase
// should need to change.
function getBlobServiceClient(): BlobServiceClient {
  const connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING;
  if (!connectionString) {
    throw new Error("AZURE_STORAGE_CONNECTION_STRING is not set");
  }
  return BlobServiceClient.fromConnectionString(connectionString);
}

function getContainerClient() {
  return getBlobServiceClient().getContainerClient(containerName as string);
}

export async function uploadBlob(
  blobPath: string,
  data: Buffer,
  contentType?: string
): Promise<void> {
  const container = getContainerClient();
  // TECH_SPEC.md §7: private container, no public access — createIfNotExists
  // defaults to private when no `access` option is passed. Idempotent, so
  // this is cheap to call on every upload rather than requiring someone to
  // provision the container by hand before the app can run.
  await container.createIfNotExists();
  const blockBlobClient = container.getBlockBlobClient(blobPath);
  await blockBlobClient.uploadData(data, {
    blobHTTPHeaders: contentType ? { blobContentType: contentType } : undefined,
  });
}

export async function downloadBlob(blobPath: string): Promise<Buffer> {
  const container = getContainerClient();
  const blockBlobClient = container.getBlockBlobClient(blobPath);
  const response = await blockBlobClient.downloadToBuffer();
  return response;
}

export async function blobExists(blobPath: string): Promise<boolean> {
  const container = getContainerClient();
  return container.getBlockBlobClient(blobPath).exists();
}

// 15 minutes, read-only, scoped to this one blob — TECH_SPEC.md §7. Only
// works against a shared-key credential; a future Managed Identity swap (see
// getBlobServiceClient above) would need a user-delegation SAS instead,
// which asks Azure AD for the signing key rather than using an account key.
export async function getDownloadUrl(blobPath: string): Promise<string> {
  const container = getContainerClient();
  const blockBlobClient = container.getBlockBlobClient(blobPath);
  return blockBlobClient.generateSasUrl({
    permissions: BlobSASPermissions.parse("r"),
    expiresOn: new Date(Date.now() + 15 * 60 * 1000),
  });
}
