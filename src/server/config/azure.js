// Azure Blob Storage Configuration
const { BlobServiceClient, StorageSharedKeyCredential, generateBlobSASQueryParameters, BlobSASPermissions } = require('@azure/storage-blob');

// Azure Storage Configuration
const AZURE_STORAGE_ACCOUNT = process.env.AZURE_STORAGE_ACCOUNT_NAME || 'lenokidsapp';
const AZURE_BLOB_ENDPOINT = `https://${AZURE_STORAGE_ACCOUNT}.blob.core.windows.net`;
const DEFAULT_CONTAINER = process.env.AZURE_STORAGE_CONTAINER_NAME || 'videos'; // Default to 'videos' (plural)

/**
 * Constructs a full Azure Blob Storage URL
 */
function getAzureBlobUrl(blobName, containerName = DEFAULT_CONTAINER) {
  if (blobName.startsWith('http://') || blobName.startsWith('https://')) {
    return blobName;
  }
  
  // Clean blob name - remove leading slashes and encode special characters
  let cleanBlobName = blobName.startsWith('/') ? blobName.substring(1) : blobName;
  // URL encode the blob name to handle special characters
  cleanBlobName = encodeURIComponent(cleanBlobName).replace(/%2F/g, '/'); // Keep forward slashes
  
  const url = `${AZURE_BLOB_ENDPOINT}/${containerName}/${cleanBlobName}`;
  console.log('Constructed Azure blob URL:', url);
  return url;
}

/**
 * Generates a SAS token for a blob to allow temporary access
 */
async function getAzureBlobUrlWithSAS(blobName, containerName = DEFAULT_CONTAINER, expiresInMinutes = 60) {
  try {
    // Check if connection string exists and is not empty
    const connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING;
    if (!connectionString || connectionString.trim() === '') {
      console.warn('No AZURE_STORAGE_CONNECTION_STRING found. Using public URL');
      return getAzureBlobUrl(blobName, containerName);
    }

    const blobServiceClient = BlobServiceClient.fromConnectionString(
      connectionString
    );
    
    const containerClient = blobServiceClient.getContainerClient(containerName);
    const blobClient = containerClient.getBlobClient(blobName);
    
    const accountName = AZURE_STORAGE_ACCOUNT;
    const accountKey = extractAccountKey(process.env.AZURE_STORAGE_CONNECTION_STRING);
    
    if (!accountKey) {
      throw new Error('Could not extract account key from connection string');
    }
    
    const sharedKeyCredential = new StorageSharedKeyCredential(accountName, accountKey);
    
    const expiresOn = new Date();
    expiresOn.setMinutes(expiresOn.getMinutes() + expiresInMinutes);
    
    const sasToken = generateBlobSASQueryParameters(
      {
        containerName: containerName,
        blobName: blobName,
        permissions: BlobSASPermissions.parse('r'),
        expiresOn: expiresOn
      },
      sharedKeyCredential
    ).toString();
    
    const baseUrl = getAzureBlobUrl(blobName, containerName);
    return `${baseUrl}?${sasToken}`;
  } catch (error) {
    console.error('Error generating SAS token:', error);
    return getAzureBlobUrl(blobName, containerName);
  }
}

function extractAccountKey(connectionString) {
  if (!connectionString) return null;
  const match = connectionString.match(/AccountKey=([^;]+)/);
  return match ? match[1] : null;
}

function getBlobNameFromUrl(url) {
  try {
    const urlObj = new URL(url);
    const pathParts = urlObj.pathname.split('/').filter(Boolean);
    if (pathParts.length > 1) {
      // Container name is first part, blob name is the rest
      return pathParts.slice(1).join('/');
    }
    return pathParts[0] || '';
  } catch (error) {
    console.error('Error parsing blob URL:', error);
    // If URL parsing fails, try to extract blob name manually
    if (url.includes('.blob.core.windows.net/')) {
      const parts = url.split('.blob.core.windows.net/');
      if (parts.length > 1) {
        const afterDomain = parts[1];
        const pathParts = afterDomain.split('/').filter(Boolean);
        if (pathParts.length > 1) {
          return pathParts.slice(1).join('/');
        }
        return pathParts[0] || '';
      }
    }
    return url;
  }
}

function isAzureBlobUrl(url) {
  return url.includes('.blob.core.windows.net');
}

const azureStorageConfig = {
  accountName: AZURE_STORAGE_ACCOUNT,
  endpoint: AZURE_BLOB_ENDPOINT,
  defaultContainer: DEFAULT_CONTAINER,
};

module.exports = {
  getAzureBlobUrl,
  getAzureBlobUrlWithSAS,
  getBlobNameFromUrl,
  isAzureBlobUrl,
  azureStorageConfig,
  AZURE_BLOB_ENDPOINT,
  DEFAULT_CONTAINER,
  AZURE_STORAGE_ACCOUNT,
};

