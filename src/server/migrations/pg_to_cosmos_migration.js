/**
 * PostgreSQL to Azure Cosmos DB Migration Script
 * 
 * This script migrates all data from PostgreSQL tables to Azure Cosmos DB containers.
 * 
 * Usage:
 *   1. Set your Cosmos DB credentials in .env file:
 *      - COSMOS_DB_CONNECTION_STRING or COSMOS_DB_ENDPOINT + COSMOS_DB_KEY
 *      - COSMOS_DB_DATABASE_ID (default: 'lenokids')
 *   2. Ensure PostgreSQL connection is configured in .env
 *   3. Run: node src/server/migrations/pg_to_cosmos_migration.js
 */

require('dotenv').config();
const { Pool } = require('pg');
const { CosmosClient } = require('@azure/cosmos');

// PostgreSQL connection
const pgPool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'lenokids',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
});

// Cosmos DB connection
let cosmosEndpoint, cosmosKey, cosmosDatabaseId;

if (process.env.COSMOS_DB_CONNECTION_STRING) {
  const connString = process.env.COSMOS_DB_CONNECTION_STRING.trim();
  const endpointMatch = connString.match(/AccountEndpoint=([^;]+)/i);
  const keyMatch = connString.match(/AccountKey=([^;]+)/i);
  
  if (endpointMatch && keyMatch) {
    cosmosEndpoint = endpointMatch[1].trim().replace(/AccountEndpoint=/i, '');
    cosmosKey = keyMatch[1].trim().replace(/AccountKey=/i, '');
  } else {
    throw new Error('Invalid Cosmos DB connection string format');
  }
} else {
  cosmosEndpoint = process.env.COSMOS_DB_ENDPOINT;
  cosmosKey = process.env.COSMOS_DB_KEY;
}

if (!cosmosEndpoint || !cosmosKey) {
  throw new Error('Cosmos DB credentials not found. Set COSMOS_DB_CONNECTION_STRING or COSMOS_DB_ENDPOINT + COSMOS_DB_KEY');
}

cosmosDatabaseId = process.env.COSMOS_DB_DATABASE_ID || 'lenokids';

const cosmosClient = new CosmosClient({ endpoint: cosmosEndpoint, key: cosmosKey });

// Table to Container mapping
const tableToContainerMap = {
  // Core tables
  'levels': { container: 'levels', partitionKey: '/levelid' },
  'sessions': { container: 'sessions', partitionKey: '/levelid' },
  'questions': { container: 'questions', partitionKey: '/sessionid' },
  'answers': { container: 'answers', partitionKey: '/questionid' },
  'users': { container: 'users', partitionKey: '/id' },
  'child': { container: 'child', partitionKey: '/phonenumber' },
  'progress': { container: 'progress', partitionKey: '/childid' },
  
  // Additional tables
  'videoLogs': { container: 'videoLogs', partitionKey: '/childid' },
  'spellingWords': { container: 'spellingWords', partitionKey: '/category' },
  'userStates': { container: 'userStates', partitionKey: '/phonenumber' },
  'classes': { container: 'classes', partitionKey: '/idclass' },
  'storytelling': { container: 'storytelling', partitionKey: '/idstorytelling' },
  'handwriting': { container: 'handwriting', partitionKey: '/idhandwriting' },
  'reports': { container: 'reports', partitionKey: '/childphonenumber' },
  'storytellingReports': { container: 'storytellingReports', partitionKey: '/childphonenumber' },
  'handwritingReports': { container: 'handwritingReports', partitionKey: '/childphonenumber' },
  'userAccessToService': { container: 'userAccessToService', partitionKey: '/phonenumber' },
  'userContentCount': { container: 'userContentCount', partitionKey: '/phonenumber' },
  'userSubscriptions': { container: 'userSubscriptions', partitionKey: '/phonenumber' },
  'media': { container: 'media', partitionKey: '/id' },
  'storyFeedback': { container: 'storyFeedback', partitionKey: '/id' },
  'story_feedback': { container: 'storyFeedback', partitionKey: '/id' },
  
  // Handwriting tables (new structure)
  'handwriting_levels': { container: 'handwritingLevels', partitionKey: '/level_id' },
  'handwriting_sessions': { container: 'handwritingSessions', partitionKey: '/level_id' },
  'handwriting_scores': { container: 'handwritingScores', partitionKey: '/child_id' },
};

// Helper function to convert PostgreSQL row to Cosmos DB document
function convertRowToDocument(row, partitionKeyPath) {
  const doc = { ...row };
  
  // Extract partition key value
  const partitionKeyParts = partitionKeyPath.replace(/^\//, '').split('/');
  let partitionValue = doc;
  for (const part of partitionKeyParts) {
    partitionValue = partitionValue?.[part];
  }
  
  // Ensure id field exists (Cosmos DB requirement)
  if (!doc.id) {
    // Try common ID fields
    const idFields = ['id', 'levelid', 'sessionid', 'questionid', 'userid', 'childid', 'phonenumber'];
    for (const field of idFields) {
      if (doc[field] !== undefined) {
        doc.id = String(doc[field]);
        break;
      }
    }
    // If still no ID, generate one
    if (!doc.id) {
      doc.id = `${partitionValue || 'default'}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
  } else {
    doc.id = String(doc.id);
  }
  
  // Convert partition key to string if needed
  if (partitionValue !== undefined && partitionValue !== null) {
    doc._partitionKey = String(partitionValue);
  } else {
    doc._partitionKey = 'default';
  }
  
  // Convert dates to ISO strings
  Object.keys(doc).forEach(key => {
    if (doc[key] instanceof Date) {
      doc[key] = doc[key].toISOString();
    } else if (doc[key] && typeof doc[key] === 'object' && doc[key].constructor === Object) {
      // Handle JSONB fields
      doc[key] = doc[key];
    }
  });
  
  return doc;
}

// Get all tables from PostgreSQL
async function getPostgreSQLTables() {
  const result = await pgPool.query(`
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_type = 'BASE TABLE'
    ORDER BY table_name
  `);
  return result.rows.map(row => row.table_name);
}

// Export data from PostgreSQL table
async function exportTableData(tableName) {
  try {
    const result = await pgPool.query(`SELECT * FROM ${tableName}`);
    console.log(`  ✅ Exported ${result.rows.length} rows from ${tableName}`);
    return result.rows;
  } catch (error) {
    console.error(`  ❌ Error exporting ${tableName}:`, error.message);
    return [];
  }
}

// Create Cosmos DB database and containers
async function initializeCosmosDB() {
  try {
    // Create database if it doesn't exist
    const { database } = await cosmosClient.databases.createIfNotExists({
      id: cosmosDatabaseId
    });
    console.log(`✅ Cosmos DB database '${cosmosDatabaseId}' ready\n`);
    
    // Create all containers
    const containerDefs = Object.values(tableToContainerMap).reduce((acc, def) => {
      const key = `${def.container}_${def.partitionKey}`;
      if (!acc[key]) {
        acc[key] = def;
      }
      return acc;
    }, {});
    
    const containers = {};
    for (const def of Object.values(containerDefs)) {
      try {
        const { container } = await database.containers.createIfNotExists({
          id: def.container,
          partitionKey: { paths: [def.partitionKey] }
        });
        containers[def.container] = container;
        console.log(`  ✅ Container '${def.container}' ready (partition: ${def.partitionKey})`);
      } catch (error) {
        console.error(`  ❌ Error creating container ${def.container}:`, error.message);
      }
    }
    
    return { database, containers };
  } catch (error) {
    console.error('❌ Error initializing Cosmos DB:', error.message);
    throw error;
  }
}

// Import data to Cosmos DB container
async function importToContainer(container, documents, tableName) {
  if (documents.length === 0) {
    console.log(`  ⚠️  No data to import for ${tableName}`);
    return { imported: 0, errors: 0 };
  }
  
  let imported = 0;
  let errors = 0;
  
  // Import in batches of 100 (Cosmos DB batch limit)
  const batchSize = 100;
  for (let i = 0; i < documents.length; i += batchSize) {
    const batch = documents.slice(i, i + batchSize);
    
    try {
      // Use bulk operations for better performance
      const operations = batch.map(doc => ({
        operationType: 'Upsert',
        resourceBody: doc
      }));
      
      const { result: results } = await container.items.bulk(operations);
      
      // Count successes and failures
      results.forEach(result => {
        if (result.statusCode >= 200 && result.statusCode < 300) {
          imported++;
        } else {
          errors++;
          console.error(`    ⚠️  Failed to import document: ${result.statusCode} - ${JSON.stringify(result)}`);
        }
      });
    } catch (error) {
      // Fallback to individual inserts if bulk fails
      console.log(`    ⚠️  Bulk import failed, trying individual inserts...`);
      for (const doc of batch) {
        try {
          await container.items.upsert(doc);
          imported++;
        } catch (err) {
          errors++;
          if (errors <= 5) { // Only show first 5 errors
            console.error(`    ⚠️  Failed to import document: ${err.message}`);
          }
        }
      }
    }
  }
  
  return { imported, errors };
}

// Main migration function
async function migrate() {
  console.log('🚀 Starting PostgreSQL to Cosmos DB Migration\n');
  console.log('📋 Configuration:');
  console.log(`   PostgreSQL: ${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || 5432}/${process.env.DB_NAME || 'lenokids'}`);
  console.log(`   Cosmos DB: ${cosmosDatabaseId}\n`);
  
  try {
    // Test PostgreSQL connection
    console.log('🔌 Testing PostgreSQL connection...');
    await pgPool.query('SELECT NOW()');
    console.log('✅ PostgreSQL connected\n');
    
    // Test Cosmos DB connection
    console.log('🔌 Testing Cosmos DB connection...');
    await cosmosClient.databases.readAll().fetchNext();
    console.log('✅ Cosmos DB connected\n');
    
    // Get all PostgreSQL tables
    console.log('📊 Discovering PostgreSQL tables...');
    const tables = await getPostgreSQLTables();
    console.log(`   Found ${tables.length} tables: ${tables.join(', ')}\n`);
    
    // Initialize Cosmos DB
    console.log('🏗️  Initializing Cosmos DB containers...');
    const { database, containers } = await initializeCosmosDB();
    console.log('');
    
    // Migrate each table
    const migrationResults = [];
    
    for (const tableName of tables) {
      const mapping = tableToContainerMap[tableName];
      
      if (!mapping) {
        console.log(`⚠️  Skipping ${tableName} (no container mapping found)`);
        continue;
      }
      
      const container = containers[mapping.container];
      if (!container) {
        console.log(`⚠️  Skipping ${tableName} (container '${mapping.container}' not found)`);
        continue;
      }
      
      console.log(`📦 Migrating ${tableName} → ${mapping.container}...`);
      
      // Export from PostgreSQL
      const rows = await exportTableData(tableName);
      
      if (rows.length === 0) {
        console.log(`  ⚠️  No data in ${tableName}, skipping\n`);
        continue;
      }
      
      // Convert rows to Cosmos DB documents
      const documents = rows.map(row => convertRowToDocument(row, mapping.partitionKey));
      
      // Import to Cosmos DB
      const result = await importToContainer(container, documents, tableName);
      
      console.log(`  ✅ Imported ${result.imported} documents, ${result.errors} errors\n`);
      
      migrationResults.push({
        table: tableName,
        container: mapping.container,
        exported: rows.length,
        imported: result.imported,
        errors: result.errors
      });
    }
    
    // Print summary
    console.log('📊 Migration Summary:');
    console.log('═'.repeat(60));
    console.log('Table'.padEnd(25) + 'Container'.padEnd(25) + 'Exported'.padEnd(10) + 'Imported');
    console.log('─'.repeat(60));
    
    let totalExported = 0;
    let totalImported = 0;
    let totalErrors = 0;
    
    migrationResults.forEach(result => {
      console.log(
        result.table.padEnd(25) + 
        result.container.padEnd(25) + 
        result.exported.toString().padEnd(10) + 
        result.imported.toString()
      );
      totalExported += result.exported;
      totalImported += result.imported;
      totalErrors += result.errors;
    });
    
    console.log('─'.repeat(60));
    console.log(`Total: ${totalExported} exported, ${totalImported} imported, ${totalErrors} errors`);
    console.log('═'.repeat(60));
    
    if (totalErrors === 0) {
      console.log('\n✅ Migration completed successfully!');
    } else {
      console.log(`\n⚠️  Migration completed with ${totalErrors} errors`);
    }
    
  } catch (error) {
    console.error('\n❌ Migration failed:', error);
    throw error;
  } finally {
    await pgPool.end();
    console.log('\n🔌 Database connections closed');
  }
}

// Run migration
if (require.main === module) {
  migrate()
    .then(() => {
      console.log('\n✨ Done!');
      process.exit(0);
    })
    .catch(error => {
      console.error('\n💥 Migration failed:', error);
      process.exit(1);
    });
}

module.exports = { migrate };

