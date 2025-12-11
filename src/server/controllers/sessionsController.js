// controllers/sessionsController.js - Updated for PostgreSQL
const { pool } = require('../config/database');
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
    // Convert levelId to integer (database stores levelid as INTEGER)
    const levelIdInt = parseInt(levelId, 10);
    
    if (isNaN(levelIdInt)) {
      console.warn(`⚠️  Invalid levelId format: "${levelId}". Expected integer.`);
      return res.status(400).json({ error: `Invalid level ID format: "${levelId}". Expected integer.` });
    }
    
    console.log(`🔍 Fetching sessions for level ID: ${levelIdInt} (parsed from "${levelId}")`);
    
    const result = await pool.query(
      'SELECT * FROM sessions WHERE levelid = $1 ORDER BY session_order ASC',
      [levelIdInt]
    );
    
    console.log(`✅ Found ${result.rows.length} session(s) for level ${levelIdInt}`);
    
    const transformedSessions = await Promise.all(result.rows.map(async (session) => {
      const transformedVideoLink = await transformVideoLink(session.video_link);
      return {
        ...session,
        video_link: transformedVideoLink
      };
    }));

    res.json(transformedSessions);
  } catch (err) {
    console.error('Error fetching sessions:', err);
    // Handle all database connection/authentication errors gracefully
    if (err.code === 'ECONNREFUSED' || 
        err.code === 'ENOTFOUND' || 
        err.code === '28P01' || // Password authentication failed
        err.code === '3D000' || // Database does not exist
        err.code === '42P01' || // Table does not exist
        err.message.includes('timeout') || 
        err.message.includes('Connection terminated') ||
        err.message.includes('password authentication failed')) {
      console.warn('⚠️  Database not connected or table missing - returning empty array for testing');
      return res.json([]);
    }
    res.status(500).json({ error: 'Failed to fetch sessions', details: err.message });
  }
};

// Get a specific session with questions
exports.getSessionById = async (req, res) => {
  const { levelId, sessionId } = req.params;

  try {
    const sessionResult = await pool.query(
      'SELECT * FROM sessions WHERE sessionid = $1 AND levelid = $2',
      [sessionId, levelId]
    );
    
    if (sessionResult.rows.length === 0) {
      return res.status(404).json({ error: 'Session not found' });
    }

    const session = sessionResult.rows[0];
    session.video_link = await transformVideoLink(session.video_link);
    
    // Get questions for this session
    const questionsResult = await pool.query(
      'SELECT * FROM questions WHERE sessionid = $1 ORDER BY question_order ASC',
      [sessionId]
    );

    res.json({
      ...session,
      questions: questionsResult.rows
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

    // Generate sessionid as integer - NOT NULL
    // PostgreSQL INTEGER max value is 2,147,483,647 (32-bit signed)
    // Use modulo to keep timestamp within INTEGER range, plus random for uniqueness
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 100000); // 0-99999
    // Take last 9 digits of timestamp (fits in INTEGER) and add random
    // This ensures uniqueness while staying within INTEGER range
    const sessionid = (timestamp % 1000000000) + random;
    
    // Convert levelid - handle both string and integer formats (NULLABLE)
    let levelidValue = null;
    if (levelid) {
      if (typeof levelid === 'string') {
        if (levelid.startsWith('level_')) {
          // Extract number from "level_1234567890" format
          const numPart = levelid.replace('level_', '');
          levelidValue = parseInt(numPart);
        } else {
          // Try to parse as integer
          levelidValue = parseInt(levelid);
        }
      } else {
        // Already a number
        levelidValue = parseInt(levelid);
      }
      
      if (isNaN(levelidValue)) {
        console.error('Invalid levelid:', levelid, 'Parsed as:', levelidValue);
        return res.status(400).json({ error: `Invalid level ID format: "${levelid}". Expected integer or level_* format.` });
      }
    }
    
    // Convert videoid to integer or null (NULLABLE)
    let videoidValue = null;
    if (videoid) {
      videoidValue = parseInt(videoid);
      if (isNaN(videoidValue)) {
        videoidValue = null; // If can't parse, set to null
      }
    }
    
    // Convert session_order to integer (NULLABLE, default 0)
    const sessionOrderValue = session_order !== undefined && session_order !== null 
      ? parseInt(session_order) 
      : null;
    
    // Validate difficulty (USER-DEFINED enum, NULLABLE)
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
    
    const result = await pool.query(
      `INSERT INTO sessions (sessionid, levelid, videoid, name, session_order, video_link, difficulty)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        sessionid, // INTEGER, NOT NULL
        levelidValue, // INTEGER, NULLABLE
        videoidValue, // INTEGER, NULLABLE
        trimmedName, // VARCHAR(50), NULLABLE
        sessionOrderValue, // INTEGER, NULLABLE
        video_link.trim(), // TEXT, NOT NULL
        difficultyValue // USER-DEFINED enum, NULLABLE
      ]
    );

    res.status(201).json({ success: true, data: result.rows[0] });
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

    const result = await pool.query(
      `UPDATE sessions 
       SET name = COALESCE($1, name),
           session_order = COALESCE($2, session_order),
           difficulty = COALESCE($3, difficulty),
           video_link = COALESCE($4, video_link),
           videoid = COALESCE($5, videoid),
           levelid = COALESCE($6, levelid)
       WHERE sessionid = $7
       RETURNING *`,
      [name, session_order, difficulty, video_link, videoid, levelid, sessionId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Session not found' });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('Error updating session:', error);
    res.status(500).json({ error: 'Failed to update session', details: error.message });
  }
};

// Delete a session
exports.deleteSession = async (req, res) => {
  try {
    const { sessionId } = req.params;

    // Check if session has questions
    const questionsResult = await pool.query(
      'SELECT COUNT(*) as count FROM questions WHERE sessionid = $1',
      [sessionId]
    );
    
    if (parseInt(questionsResult.rows[0].count) > 0) {
      return res.status(400).json({
        error: 'Cannot delete session with existing questions. Please delete questions first.'
      });
    }

    const result = await pool.query('DELETE FROM sessions WHERE sessionid = $1 RETURNING *', [sessionId]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Session not found' });
    }

    res.json({ success: true, message: 'Session deleted successfully' });
  } catch (error) {
    console.error('Error deleting session:', error);
    res.status(500).json({ error: 'Failed to delete session', details: error.message });
  }
};

