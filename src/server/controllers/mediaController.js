// controllers/mediaController.js - Updated for PostgreSQL
const { listBlobsInContainer } = require('../services/azureBlobService');
const { getAzureBlobUrlWithSAS } = require('../config/azure');

exports.getAllMedia = async (req, res) => {
  try {
    const containerName = req.query.container || 'videos';
    
    // List blobs directly from Azure Blob Storage
    const blobs = await listBlobsInContainer(containerName);
    
    // Generate accessible URLs with SAS tokens
    const mediaWithUrls = await Promise.all(blobs.map(async (blob) => {
      try {
        const accessibleUrl = await getAzureBlobUrlWithSAS(blob.name, blob.container, 60);
        return {
          name: blob.name,
          url: accessibleUrl,
          blob_name: blob.name,
          container_name: blob.container,
          size: blob.properties.contentLength,
          lastModified: blob.properties.lastModified,
          contentType: blob.properties.contentType
        };
      } catch (error) {
        return {
          name: blob.name,
          url: blob.url,
          blob_name: blob.name,
          container_name: blob.container,
          size: blob.properties.contentLength,
          lastModified: blob.properties.lastModified,
          contentType: blob.properties.contentType
        };
      }
    }));
    
    res.status(200).json({
      success: true,
      count: mediaWithUrls.length,
      data: mediaWithUrls
    });
  } catch (error) {
    console.error('Error fetching media:', error);
    res.status(500).json({ error: 'Server error', details: error.message });
  }
};

exports.getVideoMedia = async (req, res) => {
  try {
    const containerName = req.query.container || 'videos';
    
    // Check if Azure is configured
    if (!process.env.AZURE_STORAGE_CONNECTION_STRING || 
        process.env.AZURE_STORAGE_CONNECTION_STRING.trim() === '' ||
        process.env.AZURE_STORAGE_CONNECTION_STRING === 'your_connection_string') {
      console.warn('⚠️ Azure Blob Storage not configured - returning empty video list');
      return res.status(200).json({
        success: true,
        count: 0,
        data: [],
        message: 'Azure Blob Storage is not configured. Please configure AZURE_STORAGE_CONNECTION_STRING in your environment variables.'
      });
    }
    
    // List blobs directly from Azure Blob Storage
    const blobs = await listBlobsInContainer(containerName);
    
    // Filter for video files
    const videoExtensions = ['.mp4', '.mov', '.avi', '.webm', '.mkv', '.m4v', '.flv'];
    const videoBlobs = blobs.filter(blob => {
      const name = blob.name.toLowerCase();
      return videoExtensions.some(ext => name.endsWith(ext));
    });
    
    // Generate accessible URLs with SAS tokens
    const videosWithUrls = await Promise.all(videoBlobs.map(async (blob) => {
      try {
        const accessibleUrl = await getAzureBlobUrlWithSAS(blob.name, blob.container, 60);
        return {
          name: blob.name,
          url: accessibleUrl,
          blob_name: blob.name,
          container_name: blob.container,
          size: blob.properties.contentLength,
          lastModified: blob.properties.lastModified,
          contentType: blob.properties.contentType || 'video/mp4'
        };
      } catch (error) {
        return {
          name: blob.name,
          url: blob.url,
          blob_name: blob.name,
          container_name: blob.container,
          size: blob.properties.contentLength,
          lastModified: blob.properties.lastModified,
          contentType: blob.properties.contentType || 'video/mp4'
        };
      }
    }));
    
    res.status(200).json({
      success: true,
      count: videosWithUrls.length,
      data: videosWithUrls
    });
  } catch (error) {
    console.error('Error fetching video media:', error);
    // Return empty array instead of error if Azure is not available
    res.status(200).json({
      success: true,
      count: 0,
      data: [],
      message: 'Unable to connect to Azure Blob Storage. Please check your configuration.',
      error: error.message
    });
  }
};

exports.getMediaById = async (req, res) => {
  try {
    const blobName = req.params.mediaId;
    const containerName = req.query.container || 'videos';
    
    // Get blob URL with SAS token
    try {
      const accessibleUrl = await getAzureBlobUrlWithSAS(blobName, containerName, 60);
      res.status(200).json({ 
        success: true, 
        data: {
          name: blobName,
          url: accessibleUrl,
          blob_name: blobName,
          container_name: containerName
        }
      });
    } catch (error) {
      res.status(404).json({ error: 'Media not found', details: error.message });
    }
  } catch (error) {
    console.error('Error fetching media:', error);
    res.status(500).json({ error: 'Server error', details: error.message });
  }
};

