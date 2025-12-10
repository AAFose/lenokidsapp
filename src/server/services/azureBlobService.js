// Azure Blob Storage Service - Updated for Cosmos DB
// Note: Media sync functionality would need to be adapted for Cosmos DB
const { BlobServiceClient } = require('@azure/storage-blob');
const cosmosService = require('./cosmosService');
const { getAzureBlobUrlWithSAS } = require('../config/azure');

const AZURE_STORAGE_ACCOUNT = process.env.AZURE_STORAGE_ACCOUNT_NAME || 'lenokidsapp';
const DEFAULT_CONTAINER = process.env.AZURE_STORAGE_CONTAINER_NAME || 'videos';
const AZURE_BLOB_ENDPOINT = `https://${AZURE_STORAGE_ACCOUNT}.blob.core.windows.net`;

function getBlobServiceClient() {
  if (process.env.AZURE_STORAGE_CONNECTION_STRING && 
      process.env.AZURE_STORAGE_CONNECTION_STRING.trim() !== '' &&
      process.env.AZURE_STORAGE_CONNECTION_STRING !== 'your_connection_string') {
    try {
      return BlobServiceClient.fromConnectionString(
        process.env.AZURE_STORAGE_CONNECTION_STRING
      );
    } catch (error) {
      throw new Error(`Invalid AZURE_STORAGE_CONNECTION_STRING: ${error.message}`);
    }
  }
  throw new Error('AZURE_STORAGE_CONNECTION_STRING is not configured');
}

async function listBlobsInContainer(containerName = DEFAULT_CONTAINER) {
  try {
    const blobServiceClient = getBlobServiceClient();
    const containerClient = blobServiceClient.getContainerClient(containerName);
    
    const exists = await containerClient.exists();
    if (!exists) {
      throw new Error(`Container "${containerName}" does not exist`);
    }

    const blobs = [];
    for await (const blob of containerClient.listBlobsFlat()) {
      const blobUrl = `${AZURE_BLOB_ENDPOINT}/${containerName}/${blob.name}`;
      blobs.push({
        name: blob.name,
        url: blobUrl,
        properties: blob.properties,
        metadata: blob.metadata || {},
        container: containerName
      });
    }

    return blobs;
  } catch (error) {
    console.error('Error listing blobs:', error);
    throw error;
  }
}

async function getAllMedia(containerName = null) {
  try {
    const query = containerName
      ? {
          query: 'SELECT * FROM c WHERE c.container_name = @container ORDER BY c.created_at DESC',
          parameters: [{ name: '@container', value: containerName }]
        }
      : {
          query: 'SELECT * FROM c ORDER BY c.created_at DESC'
        };

    const media = await cosmosService.query('media', query);
    
    // Generate accessible URLs
    const mediaWithUrls = await Promise.all(media.map(async (item) => {
      try {
        const accessibleUrl = await getAzureBlobUrlWithSAS(item.blob_name, item.container_name, 60);
        return { ...item, accessible_url: accessibleUrl };
      } catch (error) {
        return { ...item, accessible_url: item.url };
      }
    }));

    return mediaWithUrls;
  } catch (error) {
    console.error('Error getting media:', error);
    throw error;
  }
}

async function getVideoMedia() {
  try {
    const videos = await cosmosService.query('media', {
      query: "SELECT * FROM c WHERE c.file_type IN ('mp4', 'mov', 'avi', 'webm', 'mkv') ORDER BY c.filename ASC"
    });

    const videosWithUrls = await Promise.all(videos.map(async (video) => {
      try {
        const accessibleUrl = await getAzureBlobUrlWithSAS(video.blob_name, video.container_name, 60);
        return { ...video, accessible_url: accessibleUrl, playable_url: accessibleUrl };
      } catch (error) {
        return { ...video, accessible_url: video.url, playable_url: video.url };
      }
    }));

    return videosWithUrls;
  } catch (error) {
    console.error('Error getting video media:', error);
    throw error;
  }
}

async function getMediaById(mediaId) {
  try {
    return await cosmosService.getItem('media', mediaId, mediaId);
  } catch (error) {
    console.error('Error getting media by ID:', error);
    throw error;
  }
}

module.exports = {
  listBlobsInContainer,
  getAllMedia,
  getMediaById,
  getVideoMedia,
  AZURE_BLOB_ENDPOINT,
  DEFAULT_CONTAINER
};

