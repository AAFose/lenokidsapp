// controllers/videoController.js - Updated for Cosmos DB
const cosmosService = require('../services/cosmosService');
const { getAzureBlobUrlWithSAS, isAzureBlobUrl, getBlobNameFromUrl } = require('../config/azure');

exports.getAllVideos = async (req, res) => {
  try {
    const videos = await cosmosService.query('videoLogs', {
      query: 'SELECT * FROM c'
    });

    const videosWithUrls = await Promise.all(videos.map(async (video) => {
      let videoUrl = video.url;
      if (isAzureBlobUrl(videoUrl)) {
        try {
          const blobName = getBlobNameFromUrl(videoUrl);
          videoUrl = await getAzureBlobUrlWithSAS(blobName, 'videos', 240);
        } catch (error) {
          console.error(`Error generating SAS for video ${video.videoid}:`, error);
        }
      }
      return { ...video, url: videoUrl };
    }));

    res.status(200).json(videosWithUrls);
  } catch (error) {
    console.error("Error fetching videos:", error);
    res.status(500).json({ error: "Server error" });
  }
};

exports.getVideosBySession = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const videos = await cosmosService.query('videoLogs', {
      query: 'SELECT * FROM c WHERE c.sessionid = @sessionId',
      parameters: [{ name: '@sessionId', value: sessionId }]
    });
    res.status(200).json(videos);
  } catch (error) {
    console.error("Error fetching videos:", error);
    res.status(500).json({ error: "Server error" });
  }
};

