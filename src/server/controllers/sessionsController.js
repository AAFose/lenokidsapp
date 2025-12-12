// controllers/sessionsController.js - Updated for Cosmos DB
const cosmosService = require('../services/cosmosService');
const { getAzureBlobUrl, isAzureBlobUrl, getAzureBlobUrlWithSAS, getBlobNameFromUrl } = require('../config/azure');

// Helper function to transform video_link URLs
async function transformVideoLink(videoLink) {
  if (!videoLink || videoLink.trim() === '') {
    console.warn('Empty video_link provided');
    return videoLink;
  }
  
  console.log('Transforming video_link:', videoLink.substring(0, 100));
  
  // YouTube videos - return as-is
  if (videoLink.includes('youtube.com') || videoLink.includes('youtu.be')) {
    console.log('Detected YouTube video, returning as-is');
    return videoLink;
  }
  
  // If it's already a full HTTP/HTTPS URL (not Azure blob), return as-is
  if (videoLink.startsWith('http://') || videoLink.startsWith('https://')) {
    // Check if it's an Azure blob URL
    if (isAzureBlobUrl(videoLink)) {
      console.log('Detected Azure blob URL, attempting to generate SAS token');
      // Try to generate SAS token, but if Azure config is missing, return original URL
      try {
        const blobName = getBlobNameFromUrl(videoLink);
        if (!blobName || blobName.trim() === '') {
          console.warn('Could not extract blob name from URL, returning original');
          return videoLink; // Can't extract blob name, return original
        }
        const containerName = process.env.AZURE_STORAGE_CONTAINER_NAME || 'videos';
        const sasUrl = await getAzureBlobUrlWithSAS(blobName, containerName, 60);
        console.log('Generated SAS URL successfully');
        return sasUrl;
      } catch (error) {
        console.warn('Error generating SAS token for Azure blob, using original URL:', error.message);
        return videoLink; // Return original URL if SAS generation fails
      }
    }
    // Not Azure blob, return as-is (could be direct video URL)
    console.log('Detected direct HTTP/HTTPS URL, returning as-is');
    return videoLink;
  }
  
  // If it's just a blob name (no http/https), construct Azure URL
  const containerName = process.env.AZURE_STORAGE_CONTAINER_NAME || 'videos';
  console.log('Detected blob name, constructing Azure URL with container:', containerName);
  
  // Check if Azure connection string is valid (not placeholder)
  const connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING;
  const isValidConnectionString = connectionString && 
                                  connectionString.trim() !== '' && 
                                  connectionString !== 'your_connection_string' &&
                                  connectionString.includes('AccountKey=');
  
  if (isValidConnectionString) {
    try {
      // Try to generate SAS token for secure access
      const sasUrl = await getAzureBlobUrlWithSAS(videoLink, containerName, 60);
      console.log('Generated SAS URL for blob:', videoLink);
      return sasUrl;
    } catch (error) {
      console.warn('Error generating SAS token, falling back to public URL:', error.message);
      // Fall back to public URL
      const publicUrl = getAzureBlobUrl(videoLink, containerName);
      console.log('Using public Azure URL:', publicUrl);
      return publicUrl;
    }
  } else {
    // Azure not configured or invalid, construct public URL (blob must be public)
    const publicUrl = getAzureBlobUrl(videoLink, containerName);
    console.log('Azure not properly configured, using public URL:', publicUrl);
    return publicUrl;
  }
}

// Get all sessions for a level
exports.getSessionsByLevel = async (req, res) => {
  const { levelId } = req.params;
  
  try {
    console.log(`🔍 Fetching sessions for level ID: ${levelId}`);
    
    // Convert to string and number formats
    const levelIdStr = String(levelId);
    const levelIdNum = isNaN(parseInt(levelId)) ? null : parseInt(levelId);
    
    // Try querying with string format first
    let sessions = await cosmosService.query('sessions', {
      query: 'SELECT * FROM c WHERE c.levelid = @levelId ORDER BY c.session_order ASC',
      parameters: [{ name: '@levelId', value: levelIdStr }]
    });
    
    // If not found, try with numeric format
    if (sessions.length === 0 && levelIdNum !== null) {
      sessions = await cosmosService.query('sessions', {
        query: 'SELECT * FROM c WHERE c.levelid = @levelId ORDER BY c.session_order ASC',
        parameters: [{ name: '@levelId', value: levelIdNum }]
      });
    }
    
    console.log(`✅ Found ${sessions.length} session(s) for level ${levelId}`);
    
    const transformedSessions = await Promise.all(sessions.map(async (session) => {
      const transformedVideoLink = await transformVideoLink(session.video_link);
      return {
        ...session,
        video_link: transformedVideoLink
      };
    }));

    res.json(transformedSessions);
  } catch (err) {
    console.error('Error fetching sessions:', err);
    res.status(500).json({ error: 'Failed to fetch sessions', details: err.message });
  }
};

// Get a specific session with questions
exports.getSessionById = async (req, res) => {
  const { levelId, sessionId } = req.params;

  try {
    // Convert to strings for consistency
    const sessionIdStr = String(sessionId);
    const levelIdStr = String(levelId);
    const sessionIdNum = isNaN(parseInt(sessionId)) ? null : parseInt(sessionId);
    const levelIdNumValue = isNaN(parseInt(levelId)) ? null : parseInt(levelId);
    
    // Try querying with string format first
    let sessions = await cosmosService.query('sessions', {
      query: 'SELECT * FROM c WHERE c.sessionid = @sessionId AND c.levelid = @levelId',
      parameters: [
        { name: '@sessionId', value: sessionIdStr },
        { name: '@levelId', value: levelIdStr }
      ]
    });
    
    // If not found, try with numeric formats
    if (sessions.length === 0 && sessionIdNum !== null && levelIdNumValue !== null) {
      sessions = await cosmosService.query('sessions', {
        query: 'SELECT * FROM c WHERE c.sessionid = @sessionId AND c.levelid = @levelId',
        parameters: [
          { name: '@sessionId', value: sessionIdNum },
          { name: '@levelId', value: levelIdNumValue }
        ]
      });
    }
    
    // If still not found, try by id field
    if (sessions.length === 0) {
      sessions = await cosmosService.query('sessions', {
        query: 'SELECT * FROM c WHERE c.id = @sessionId',
        parameters: [{ name: '@sessionId', value: sessionIdStr }]
      });
    }
    
    if (sessions.length === 0) {
      return res.status(404).json({ error: 'Session not found' });
    }

    const session = sessions[0];
    session.video_link = await transformVideoLink(session.video_link);
    
    // Get questions for this session - use actual sessionid from found session
    const actualSessionId = String(session.sessionid || session.id || sessionIdStr);
    const questions = await cosmosService.query('questions', {
      query: 'SELECT * FROM c WHERE c.sessionid = @sessionId ORDER BY c.question_order ASC',
      parameters: [{ name: '@sessionId', value: actualSessionId }]
    });

    res.json({
      ...session,
      questions: questions
    });
  } catch (err) {
    console.error('Error fetching session:', err);
    res.status(500).json({ error: 'Failed to fetch session', details: err.message });
  }
};

// Create a new session
exports.createSession = async (req, res) => {
  try {
    const { levelid, name, session_order, difficulty, video_link, videoid } = req.body;

    console.log('Received session creation request:', { levelid, name, session_order, difficulty, video_link, videoid });

    // Validate required fields
    if (!levelid || !name) {
      return res.status(400).json({ error: 'Level ID and name are required' });
    }
    
    // Validate name length (max 50 characters)
    const trimmedName = name.trim();
    if (trimmedName.length === 0) {
      return res.status(400).json({ error: 'Name cannot be empty' });
    }
    if (trimmedName.length > 50) {
      return res.status(400).json({ error: 'Name must be 50 characters or less' });
    }
    
    // Validate video_link (NOT NULL in schema)
    if (!video_link || video_link.trim() === '') {
      return res.status(400).json({ error: 'Video link is required' });
    }

    // Generate sessionid
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 100000);
    const sessionid = String((timestamp % 1000000000) + random);
    
    // Convert levelid to string (Cosmos DB uses string IDs)
    const levelidValue = String(levelid);
    
    // Convert videoid to string or null
    const videoidValue = videoid ? String(videoid) : null;
    
    // Convert session_order to number or null
    const sessionOrderValue = session_order !== undefined && session_order !== null 
      ? Number(session_order) 
      : null;
    
    // Validate difficulty
    const difficultyValue = difficulty || null;
    
    console.log('Converted values:', {
      sessionid,
      levelid: levelidValue,
      videoid: videoidValue,
      name: trimmedName,
      session_order: sessionOrderValue,
      video_link: video_link.trim(),
      difficulty: difficultyValue
    });
    
    const session = {
      id: sessionid,
      sessionid: sessionid,
      levelid: levelidValue,
      videoid: videoidValue,
      name: trimmedName,
      session_order: sessionOrderValue,
      video_link: video_link.trim(),
      difficulty: difficultyValue,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const created = await cosmosService.createItem('sessions', session);

    res.status(201).json({ success: true, data: created });
  } catch (error) {
    console.error('Error creating session:', error);
    res.status(500).json({ error: 'Failed to create session', details: error.message });
  }
};

// Update a session
exports.updateSession = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { name, session_order, difficulty, video_link, levelid, videoid } = req.body;

    // Get existing session (need levelid for partition key)
    const sessionIdStr = String(sessionId);
    const sessionIdNum = isNaN(parseInt(sessionId)) ? null : parseInt(sessionId);
    
    let sessions = await cosmosService.query('sessions', {
      query: 'SELECT * FROM c WHERE c.sessionid = @sessionId OR c.id = @sessionId',
      parameters: [{ name: '@sessionId', value: sessionIdStr }]
    });
    
    // If not found, try numeric format
    if (sessions.length === 0 && sessionIdNum !== null) {
      sessions = await cosmosService.query('sessions', {
        query: 'SELECT * FROM c WHERE c.sessionid = @sessionId OR c.id = @sessionId',
        parameters: [{ name: '@sessionId', value: sessionIdNum }]
      });
    }

    if (sessions.length === 0) {
      return res.status(404).json({ error: 'Session not found' });
    }

    const existing = sessions[0];
    const actualSessionId = String(existing.sessionid || existing.id || sessionIdStr);
    const partitionKey = String(existing.levelid || levelid || actualSessionId);

    // Merge updates
    const updated = {
      ...existing,
      ...(name !== undefined && { name }),
      ...(session_order !== undefined && { session_order }),
      ...(difficulty !== undefined && { difficulty }),
      ...(video_link !== undefined && { video_link }),
      ...(videoid !== undefined && { videoid }),
      ...(levelid !== undefined && { levelid }),
      updatedAt: new Date().toISOString()
    };

    const result = await cosmosService.updateItem('sessions', actualSessionId, partitionKey, updated);

    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Error updating session:', error);
    res.status(500).json({ error: 'Failed to update session', details: error.message });
  }
};

// Delete a session
exports.deleteSession = async (req, res) => {
  try {
    const { sessionId } = req.params;

    // Get session to find partition key
    const sessionIdStr = String(sessionId);
    const sessionIdNum = isNaN(parseInt(sessionId)) ? null : parseInt(sessionId);
    
    let sessions = await cosmosService.query('sessions', {
      query: 'SELECT * FROM c WHERE c.sessionid = @sessionId OR c.id = @sessionId',
      parameters: [{ name: '@sessionId', value: sessionIdStr }]
    });
    
    // If not found, try numeric format
    if (sessions.length === 0 && sessionIdNum !== null) {
      sessions = await cosmosService.query('sessions', {
        query: 'SELECT * FROM c WHERE c.sessionid = @sessionId OR c.id = @sessionId',
        parameters: [{ name: '@sessionId', value: sessionIdNum }]
      });
    }

    if (sessions.length === 0) {
      return res.status(404).json({ error: 'Session not found' });
    }

    const session = sessions[0];
    const actualSessionId = String(session.sessionid || session.id || sessionIdStr);
    const partitionKey = String(session.levelid || actualSessionId);

    // Check if session has questions
    const questions = await cosmosService.query('questions', {
      query: 'SELECT * FROM c WHERE c.sessionid = @sessionId',
      parameters: [{ name: '@sessionId', value: actualSessionId }]
    });
    
    if (questions.length > 0) {
      return res.status(400).json({
        error: 'Cannot delete session with existing questions. Please delete questions first.'
      });
    }

    await cosmosService.deleteItem('sessions', actualSessionId, partitionKey);

    res.json({ success: true, message: 'Session deleted successfully' });
  } catch (error) {
    console.error('Error deleting session:', error);
    res.status(500).json({ error: 'Failed to delete session', details: error.message });
  }
};
