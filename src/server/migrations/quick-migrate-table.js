/**
 * Quick Manual Migration Script - One Table at a Time
 * 
 * Usage:
 *   1. Edit the CONFIG section below
 *   2. Run: node src/server/migrations/quick-migrate-table.js
 */

require('dotenv').config();
const { Pool } = require('pg');
const { CosmosClient } = require('@azure/cosmos');

// ============================================
// CONFIG - EDIT THESE VALUES
// ============================================
const CONFIG = {
  // PostgreSQL table to export
  pgTable: 'levels',
  
  // Cosmos DB container name
  cosmosContainer: 'levels',
  
  // ID field name in PostgreSQL (used for Cosmos DB 'id' field)
  idField: 'levelid',
  
  // Partition key field name in PostgreSQL
  partitionKeyField: 'levelid',
  
  // Cosmos DB partition key path (must match container definition)
  partitionKeyPath: '/levelid',
};

// ============================================
// DATABASE CONNECTIONS
// ============================================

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
  }
} else {
  cosmosEndpoint = process.env.COSMOS_DB_ENDPOINT;
  cosmosKey = process.env.COSMOS_DB_KEY;
}

if (!cosmosEndpoint || !cosmosKey) {
  console.error('❌ Cosmos DB credentials not found!');
  console.error('Set COSMOS_DB_CONNECTION_STRING or COSMOS_DB_ENDPOINT + COSMOS_DB_KEY in .env');
  process.exit(1);
}

cosmosDatabaseId = process.env.COSMOS_DB_DATABASE_ID || 'lenokids';

const cosmosClient = new CosmosClient({ endpoint: cosmosEndpoint, key: cosmosKey });

// ============================================
// MIGRATION FUNCTION
// ============================================

async function migrateTable() {
  console.log('🚀 Quick Table Migration\n');
  console.log(`📊 Table: ${CONFIG.pgTable}`);
  console.log(`📦 Container: ${CONFIG.cosmosContainer}`);
  console.log(`🔑 ID Field: ${CONFIG.idField}`);
  console.log(`📍 Partition Key: ${CONFIG.partitionKeyField}\n`);
  
  try {
    // Step 1: Connect to PostgreSQL
    console.log('🔌 Connecting to PostgreSQL...');
    await pgPool.query('SELECT NOW()');
    console.log('✅ PostgreSQL connected\n');
    
    // Step 2: Get database and container
    console.log('🔌 Connecting to Cosmos DB...');
    const database = cosmosClient.database(cosmosDatabaseId);
    
    // Create container if it doesn't exist
    try {
      await database.containers.createIfNotExists({
        id: CONFIG.cosmosContainer,
        partitionKey: { paths: [CONFIG.partitionKeyPath] }
      });
      console.log(`✅ Container '${CONFIG.cosmosContainer}' ready\n`);
    } catch (error) {
      console.error(`❌ Error creating container: ${error.message}`);
      throw error;
    }
    
    const container = database.container(CONFIG.cosmosContainer);
    
    // Step 3: Export from PostgreSQL
    console.log(`📥 Exporting data from '${CONFIG.pgTable}'...`);
    const result = await pgPool.query(`SELECT * FROM ${CONFIG.pgTable}`);
    console.log(`✅ Exported ${result.rows.length} rows\n`);
    
    if (result.rows.length === 0) {
      console.log('⚠️  No data to migrate');
      await pgPool.end();
      return;
    }
    
    // Step 4: Convert to Cosmos DB format
    console.log('🔄 Converting to Cosmos DB format...');
    const documents = result.rows.map((row, index) => {
      const doc = { ...row };
      
      // Add required 'id' field
      if (!doc.id) {
        doc.id = String(doc[CONFIG.idField] || doc.id || `doc_${index}`);
      } else {
        doc.id = String(doc.id);
      }
      
      // Add partition key
      const partitionValue = doc[CONFIG.partitionKeyField];
      doc._partitionKey = partitionValue !== undefined && partitionValue !== null 
        ? String(partitionValue) 
        : 'default';
      
      // Convert dates to ISO strings
      Object.keys(doc).forEach(key => {
        if (doc[key] instanceof Date) {
          doc[key] = doc[key].toISOString();
        }
      });
      
      return doc;
    });
    console.log(`✅ Converted ${documents.length} documents\n`);
    
    // Step 5: Import to Cosmos DB
    console.log(`📤 Importing to Cosmos DB container '${CONFIG.cosmosContainer}'...`);
    let imported = 0;
    let errors = 0;
    const errorMessages = [];
    
    // Import in batches of 50
    const batchSize = 50;
    for (let i = 0; i < documents.length; i += batchSize) {
      const batch = documents.slice(i, i + batchSize);
      
      for (const doc of batch) {
        try {
          await container.items.create(doc);
          imported++;
          if (imported % 10 === 0) {
            process.stdout.write(`\r  Progress: ${imported}/${documents.length} imported...`);
          }
        } catch (error) {
          errors++;
          if (errors <= 5) {
            errorMessages.push(`${doc.id}: ${error.message}`);
          }
        }
      }
    }
    
    console.log(`\n\n📊 Migration Summary:`);
    console.log(`   ✅ Imported: ${imported}`);
    console.log(`   ❌ Errors: ${errors}`);
    
    if (errors > 0 && errorMessages.length > 0) {
      console.log(`\n   First ${errorMessages.length} errors:`);
      errorMessages.forEach(msg => console.log(`   - ${msg}`));
    }
    
    if (errors === 0) {
      console.log('\n✅ Migration completed successfully!');
    } else {
      console.log(`\n⚠️  Migration completed with ${errors} errors`);
    }
    
  } catch (error) {
    console.error('\n❌ Migration failed:', error.message);
    throw error;
  } finally {
    await pgPool.end();
    console.log('\n🔌 Connections closed');
  }
}

// Run migration
if (require.main === module) {
  migrateTable()
    .then(() => {
      console.log('\n✨ Done!');
      process.exit(0);
    })
    .catch(error => {
      console.error('\n💥 Migration failed:', error);
      process.exit(1);
    });
}

module.exports = { migrateTable };

