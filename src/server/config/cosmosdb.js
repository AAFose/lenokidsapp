// Cosmos DB Configuration
const { CosmosClient } = require('@azure/cosmos');
require('dotenv').config();

// Support both connection string and separate endpoint/key
let endpoint, key, databaseId;

if (process.env.COSMOS_DB_CONNECTION_STRING) {
  // Parse connection string: AccountEndpoint=...;AccountKey=...
  const connString = process.env.COSMOS_DB_CONNECTION_STRING.trim();
  
  // Use regex to extract values - more reliable
  const endpointMatch = connString.match(/AccountEndpoint=([^;]+)/i);
  const keyMatch = connString.match(/AccountKey=([^;]+)/i);
  
  if (endpointMatch && keyMatch && endpointMatch[1] && keyMatch[1]) {
    endpoint = endpointMatch[1].trim();
    key = keyMatch[1].trim();
    
    // Ensure endpoint doesn't contain "AccountEndpoint=" prefix
    if (endpoint.includes('AccountEndpoint=')) {
      endpoint = endpoint.replace(/AccountEndpoint=/i, '').trim();
    }
    
    // Ensure key doesn't contain "AccountKey=" prefix
    if (key.includes('AccountKey=')) {
      key = key.replace(/AccountKey=/i, '').trim();
    }
  } else {
    throw new Error('Invalid Cosmos DB connection string format. Expected: AccountEndpoint=...;AccountKey=...');
  }
  
  databaseId = process.env.COSMOS_DB_DATABASE_ID || 'lenokids';
} else {
  // Use separate endpoint and key
  endpoint = process.env.COSMOS_DB_ENDPOINT;
  key = process.env.COSMOS_DB_KEY;
  databaseId = process.env.COSMOS_DB_DATABASE_ID || 'lenokids';
}

// Cosmos DB initialization
if (!endpoint || !key) {
  throw new Error('Cosmos DB endpoint and key must be set in environment variables (either COSMOS_DB_CONNECTION_STRING or COSMOS_DB_ENDPOINT + COSMOS_DB_KEY)');
}

const client = new CosmosClient({ endpoint, key });

// Database and container references
const database = client.database(databaseId);

// Container references (will be created if they don't exist)
const containers = {
  levels: database.container('levels'),
  sessions: database.container('sessions'),
  questions: database.container('questions'),
  answers: database.container('answers'),
  users: database.container('users'),
  child: database.container('child'),
  progress: database.container('progress'),
  videoLogs: database.container('videoLogs'),
  spellingWords: database.container('spellingWords'),
  userStates: database.container('userStates'),
  classes: database.container('classes'),
  storytelling: database.container('storytelling'),
  handwriting: database.container('handwriting'),
  reports: database.container('reports'),
  storytellingReports: database.container('storytellingReports'),
  handwritingReports: database.container('handwritingReports'),
  userAccessToService: database.container('userAccessToService'),
  userContentCount: database.container('userContentCount'),
  userSubscriptions: database.container('userSubscriptions'),
  media: database.container('media'),
  storyFeedback: database.container('storyFeedback'),
  // Handwriting containers (new structure)
  handwritingLevels: database.container('handwritingLevels'),
  handwritingSessions: database.container('handwritingSessions'),
  handwritingScores: database.container('handwritingScores'),
  spellingReports: database.container('spellingReports'),
  // Understanding (Maths) containers
  understandingLevels: database.container('understandingLevels'),
  understandingVideos: database.container('understandingVideos'),
  understandingQuestions: database.container('understandingQuestions'),
  understandingReports: database.container('understandingReports'),
  // Speaking containers
  speakingLevels: database.container('speakingLevels'),
  speakingExercises: database.container('speakingExercises'),
  speakingReports: database.container('speakingReports'),
};

// Initialize containers (create if they don't exist)
async function initializeContainers() {
  try {
    // Check if database exists, create if not
    const { database: db } = await client.databases.createIfNotExists({
      id: databaseId
    });

    // Container definitions with partition keys
    const containerDefinitions = [
      { id: 'levels', partitionKey: '/levelid' },
      { id: 'sessions', partitionKey: '/levelid' },
      { id: 'questions', partitionKey: '/sessionid' },
      { id: 'answers', partitionKey: '/questionid' },
      { id: 'users', partitionKey: '/id' },
      { id: 'child', partitionKey: '/phonenumber' },
      { id: 'progress', partitionKey: '/childid' },
      { id: 'videoLogs', partitionKey: '/childid' },
      { id: 'spellingWords', partitionKey: '/category' },
      { id: 'userStates', partitionKey: '/phonenumber' },
      { id: 'classes', partitionKey: '/idclass' },
      { id: 'storytelling', partitionKey: '/idstorytelling' },
      { id: 'handwriting', partitionKey: '/idhandwriting' },
      { id: 'reports', partitionKey: '/childphonenumber' },
      { id: 'storytellingReports', partitionKey: '/childphonenumber' },
      { id: 'handwritingReports', partitionKey: '/childphonenumber' },
      { id: 'spellingReports', partitionKey: '/childphonenumber' },
      { id: 'userAccessToService', partitionKey: '/phonenumber' },
      { id: 'userContentCount', partitionKey: '/phonenumber' },
      { id: 'userSubscriptions', partitionKey: '/phonenumber' },
      { id: 'media', partitionKey: '/id' },
      { id: 'storyFeedback', partitionKey: '/id' },
      // Handwriting containers (new structure)
      { id: 'handwritingLevels', partitionKey: '/level_id' },
      { id: 'handwritingSessions', partitionKey: '/level_id' },
      { id: 'handwritingScores', partitionKey: '/child_id' },
      // Understanding (Maths) containers
      { id: 'understandingLevels', partitionKey: '/level_id' },
      { id: 'understandingVideos', partitionKey: '/level_id' },
      { id: 'understandingQuestions', partitionKey: '/video_id' },
      { id: 'understandingReports', partitionKey: '/childphonenumber' },
      // Speaking containers
      { id: 'speakingLevels', partitionKey: '/level_id' },
      { id: 'speakingExercises', partitionKey: '/level_id' },
      { id: 'speakingReports', partitionKey: '/childphonenumber' },
    ];

    for (const def of containerDefinitions) {
      await db.containers.createIfNotExists({
        id: def.id,
        partitionKey: { paths: [def.partitionKey] }
      });
    }

    console.log('✅ Cosmos DB containers initialized');
  } catch (error) {
    console.error('❌ Error initializing Cosmos DB:', error);
    throw error;
  }
}

module.exports = {
  client,
  database,
  containers,
  initializeContainers
};
