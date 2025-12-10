// Cosmos DB Service Layer - DISABLED (using PostgreSQL instead)
// const { containers } = require('../config/cosmosdb');
const containers = {}; // Empty object since Cosmos DB is disabled

class CosmosService {
  // Generic query method - DISABLED
  async query(containerName, querySpec) {
    // Cosmos DB is disabled - using PostgreSQL instead
    console.warn(`⚠️  Cosmos DB query called for ${containerName} - Cosmos DB is disabled. Use PostgreSQL instead.`);
    throw new Error('Cosmos DB is disabled. Please use PostgreSQL database service instead.');
  }

  // Get item by ID - DISABLED
  async getItem(containerName, id, partitionKey) {
    console.warn(`⚠️  Cosmos DB getItem called for ${containerName} - Cosmos DB is disabled. Use PostgreSQL instead.`);
    throw new Error('Cosmos DB is disabled. Please use PostgreSQL database service instead.');
  }

  // Create item - DISABLED
  async createItem(containerName, item) {
    console.warn(`⚠️  Cosmos DB createItem called for ${containerName} - Cosmos DB is disabled. Use PostgreSQL instead.`);
    throw new Error('Cosmos DB is disabled. Please use PostgreSQL database service instead.');
  }

  // Update item - DISABLED
  async updateItem(containerName, id, partitionKey, updates) {
    console.warn(`⚠️  Cosmos DB updateItem called for ${containerName} - Cosmos DB is disabled. Use PostgreSQL instead.`);
    throw new Error('Cosmos DB is disabled. Please use PostgreSQL database service instead.');
  }

  // Delete item - DISABLED
  async deleteItem(containerName, id, partitionKey) {
    console.warn(`⚠️  Cosmos DB deleteItem called for ${containerName} - Cosmos DB is disabled. Use PostgreSQL instead.`);
    throw new Error('Cosmos DB is disabled. Please use PostgreSQL database service instead.');
  }

  // Level-specific methods
  async getAllLevels() {
    const querySpec = {
      query: 'SELECT * FROM c ORDER BY c.level_order ASC'
    };
    return await this.query('levels', querySpec);
  }

  async getLevelById(levelId) {
    return await this.getItem('levels', levelId, levelId);
  }

  async getSessionsByLevel(levelId) {
    const querySpec = {
      query: 'SELECT * FROM c WHERE c.levelid = @levelId ORDER BY c.session_order ASC',
      parameters: [{ name: '@levelId', value: levelId }]
    };
    return await this.query('sessions', querySpec);
  }

  async getQuestionsBySession(sessionId) {
    const querySpec = {
      query: 'SELECT * FROM c WHERE c.sessionid = @sessionId',
      parameters: [{ name: '@sessionId', value: sessionId }]
    };
    return await this.query('questions', querySpec);
  }

  // User methods
  async getUserByEmail(email) {
    const querySpec = {
      query: 'SELECT * FROM c WHERE c.email = @email',
      parameters: [{ name: '@email', value: email }]
    };
    const users = await this.query('users', querySpec);
    return users.length > 0 ? users[0] : null;
  }

  async getUserByPhone(phonenumber) {
    return await this.getItem('child', phonenumber, phonenumber);
  }

  async createUser(userData) {
    const user = {
      id: userData.id || `user_${Date.now()}`,
      ...userData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    return await this.createItem('users', user);
  }

  async createChild(childData) {
    const child = {
      phonenumber: childData.phonenumber,
      ...childData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    return await this.createItem('child', child);
  }

  async updateChild(phonenumber, updates) {
    return await this.updateItem('child', phonenumber, phonenumber, {
      ...updates,
      updatedAt: new Date().toISOString()
    });
  }

  // Classes & Games methods
  async getUncompletedClass(phonenumber, grade) {
    // Get all completed class IDs for this user
    const completedQuery = {
      query: 'SELECT c.idclass FROM c WHERE c.childphonenumber = @phonenumber',
      parameters: [{ name: '@phonenumber', value: phonenumber }]
    };
    const completed = await this.query('reports', completedQuery);
    const completedIds = completed.map(c => c.idclass);

    // Build query to exclude completed classes
    let query = 'SELECT * FROM c WHERE c.grade = @grade';
    const parameters = [{ name: '@grade', value: grade }];

    if (completedIds.length > 0) {
      // Cosmos DB doesn't support NOT IN directly, so we'll filter in code
      const allClasses = await this.query('classes', {
        query: 'SELECT * FROM c WHERE c.grade = @grade',
        parameters
      });
      return allClasses.find(c => !completedIds.includes(c.idclass)) || null;
    } else {
      const result = await this.query('classes', { query, parameters });
      return result.length > 0 ? result[0] : null;
    }
  }

  async getClassById(idclass) {
    return await this.getItem('classes', idclass, idclass);
  }

  async createReport(reportData) {
    const report = {
      id: `${reportData.childphonenumber}_${reportData.idclass}_${Date.now()}`,
      ...reportData,
      datetime: new Date().toISOString()
    };
    return await this.createItem('reports', report);
  }

  // Storytelling methods
  async getUncompletedStorytelling(phonenumber, grade) {
    const completedQuery = {
      query: 'SELECT c.idstorytelling FROM c WHERE c.childphonenumber = @phonenumber',
      parameters: [{ name: '@phonenumber', value: phonenumber }]
    };
    const completed = await this.query('storytellingReports', completedQuery);
    const completedIds = completed.map(c => c.idstorytelling);

    const allStories = await this.query('storytelling', {
      query: 'SELECT * FROM c WHERE CONTAINS(c.grade, @grade)',
      parameters: [{ name: '@grade', value: grade.toString() }]
    });

    return allStories.find(s => !completedIds.includes(s.idstorytelling)) || null;
  }

  async getStorytellingById(idstorytelling) {
    return await this.getItem('storytelling', idstorytelling, idstorytelling);
  }

  async createStorytellingReport(reportData) {
    const report = {
      id: `${reportData.childphonenumber}_${reportData.idstorytelling}_${Date.now()}`,
      ...reportData,
      datetime: new Date().toISOString()
    };
    return await this.createItem('storytellingReports', report);
  }

  // Handwriting methods
  async getUncompletedHandwriting(phonenumber) {
    const completedQuery = {
      query: 'SELECT c.idhandwriting FROM c WHERE c.childphonenumber = @phonenumber',
      parameters: [{ name: '@phonenumber', value: phonenumber }]
    };
    const completed = await this.query('handwritingReports', completedQuery);
    const completedIds = completed.map(c => c.idhandwriting);

    const allHandwriting = await this.query('handwriting', {
      query: 'SELECT * FROM c'
    });

    return allHandwriting.find(h => !completedIds.includes(h.idhandwriting)) || null;
  }

  async createHandwritingReport(reportData) {
    const report = {
      id: `${reportData.childphonenumber}_${reportData.idhandwriting}_${Date.now()}`,
      ...reportData,
      datetime: new Date().toISOString()
    };
    return await this.createItem('handwritingReports', report);
  }

  // User Access & Subscription methods
  async getUserAccessToService(phonenumber, service) {
    const querySpec = {
      query: 'SELECT * FROM c WHERE c.phonenumber = @phonenumber AND c.service = @service',
      parameters: [
        { name: '@phonenumber', value: phonenumber },
        { name: '@service', value: service }
      ]
    };
    const results = await this.query('userAccessToService', querySpec);
    return results.length > 0 ? results[0] : null;
  }

  async createUserAccessToService(accessData) {
    const access = {
      id: `${accessData.phonenumber}_${accessData.service}`,
      ...accessData,
      createdAt: new Date().toISOString()
    };
    return await this.createItem('userAccessToService', access);
  }

  async getUserContentCount(phonenumber, service, month) {
    const querySpec = {
      query: 'SELECT * FROM c WHERE c.phonenumber = @phonenumber AND c.service = @service AND c.month = @month',
      parameters: [
        { name: '@phonenumber', value: phonenumber },
        { name: '@service', value: service },
        { name: '@month', value: month }
      ]
    };
    const results = await this.query('userContentCount', querySpec);
    return results.length > 0 ? results[0] : null;
  }

  async incrementUserContentCount(phonenumber, service, month) {
    const existing = await this.getUserContentCount(phonenumber, service, month);
    if (existing) {
      return await this.updateItem('userContentCount', existing.id, phonenumber, {
        content_count: (existing.content_count || 0) + 1,
        updatedAt: new Date().toISOString()
      });
    } else {
      return await this.createItem('userContentCount', {
        id: `${phonenumber}_${service}_${month}`,
        phonenumber,
        service,
        month,
        content_count: 1,
        accessed_at: new Date().toISOString()
      });
    }
  }

  async getUserSubscription(phonenumber) {
    const querySpec = {
      query: 'SELECT * FROM c WHERE c.phonenumber = @phonenumber AND c.start_date <= @now AND c.end_date >= @now',
      parameters: [
        { name: '@phonenumber', value: phonenumber },
        { name: '@now', value: new Date().toISOString() }
      ]
    };
    const results = await this.query('userSubscriptions', querySpec);
    return results.length > 0 ? results[0] : null;
  }
}

module.exports = new CosmosService();

