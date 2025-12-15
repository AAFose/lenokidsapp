// Cosmos DB Service Layer
const { containers } = require('../config/cosmosdb');

class CosmosService {
  // Generic query method
  async query(containerName, querySpec) {
    const container = containers[containerName];
    if (!container) {
      throw new Error(`Container ${containerName} not found`);
    }
    const { resources } = await container.items.query(querySpec).fetchAll();
    return resources;
  }

  // Get item by ID
  async getItem(containerName, id, partitionKey) {
    const container = containers[containerName];
    if (!container) {
      throw new Error(`Container ${containerName} not found`);
    }
    try {
      const { resource } = await container.item(id, partitionKey).read();
      return resource;
    } catch (error) {
      if (error.code === 404) {
        return null;
      }
      throw error;
    }
  }

  // Create item
  async createItem(containerName, item) {
    const container = containers[containerName];
    if (!container) {
      throw new Error(`Container ${containerName} not found`);
    }
    const { resource } = await container.items.create(item);
    return resource;
  }

  // Update item
  async updateItem(containerName, id, partitionKey, updates) {
    const container = containers[containerName];
    if (!container) {
      throw new Error(`Container ${containerName} not found`);
    }
    const { resource } = await container.item(id, partitionKey).replace(updates);
    return resource;
  }

  // Delete item
  async deleteItem(containerName, id, partitionKey) {
    const container = containers[containerName];
    if (!container) {
      throw new Error(`Container ${containerName} not found`);
    }
    await container.item(id, partitionKey).delete();
    return { success: true };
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
    const phone = childData.phonenumber;
    const child = {
      id: phone, // ensure required id matches partition key
      phonenumber: phone,
      ...childData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    return await this.createItem('child', child);
  }

  async updateChild(phonenumber, updates) {
    // Fetch existing document to avoid replacing with a partial payload
    const existing = await this.getUserByPhone(phonenumber);
    const base = existing || { id: phonenumber, phonenumber };
    const merged = {
      ...base,
      ...updates,
      id: base.id || phonenumber,
      phonenumber,
      updatedAt: new Date().toISOString(),
      createdAt: base.createdAt || new Date().toISOString()
    };
    return await this.updateItem('child', phonenumber, phonenumber, merged);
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

  // Spelling methods
  async getUncompletedSpellingWords(phonenumber, grade) {
    try {
      // Get completed spelling sessions for this user
      const completedQuery = {
        query: 'SELECT c.wordId FROM c WHERE c.childphonenumber = @phonenumber',
        parameters: [{ name: '@phonenumber', value: phonenumber }]
      };
      const completedReports = await this.query('spellingReports', completedQuery);
      const completedWordIds = completedReports.map(c => c.wordId);

      // Get active spelling words for the grade
      const wordsQuery = {
        query: 'SELECT * FROM c WHERE c.is_active = true AND (c.grade_level = @grade OR c.grade_level = null)',
        parameters: [{ name: '@grade', value: grade || 2 }]
      };
      const allWords = await this.query('spellingWords', wordsQuery);

      // Return words that haven't been completed
      const uncompletedWords = allWords.filter(w => !completedWordIds.includes(w.id));
      
      // Return a set of 5 random words for practice
      if (uncompletedWords.length === 0) {
        return null;
      }

      // Shuffle and return up to 5 words
      const shuffled = uncompletedWords.sort(() => 0.5 - Math.random());
      return shuffled.slice(0, 5);
    } catch (error) {
      console.error('Error getting uncompleted spelling words:', error);
      return null;
    }
  }

  async createSpellingReport(reportData) {
    const report = {
      id: `${reportData.childphonenumber}_${reportData.wordId}_${Date.now()}`,
      ...reportData,
      datetime: new Date().toISOString()
    };
    return await this.createItem('spellingReports', report);
  }

  // Understanding (Maths) methods
  async getUncompletedUnderstanding(phonenumber, grade) {
    try {
      // Get all understanding levels
      const levels = await this.query('understandingLevels', {
        query: 'SELECT * FROM c ORDER BY c.level_order ASC'
      });

      if (levels.length === 0) {
        return null;
      }

      // Get completed videos for this user
      const completedQuery = {
        query: 'SELECT c.videoId FROM c WHERE c.childphonenumber = @phonenumber',
        parameters: [{ name: '@phonenumber', value: phonenumber }]
      };
      const completedReports = await this.query('understandingReports', completedQuery);
      const completedVideoIds = completedReports.map(c => c.videoId);

      // Find first level with uncompleted videos
      for (const level of levels) {
        const videos = await this.query('understandingVideos', {
          query: 'SELECT * FROM c WHERE c.level_id = @levelId ORDER BY c.video_order ASC',
          parameters: [{ name: '@levelId', value: String(level.level_id) }]
        });

        const uncompletedVideo = videos.find(v => !completedVideoIds.includes(String(v.video_id)));
        
        if (uncompletedVideo) {
          return {
            ...uncompletedVideo,
            level: level
          };
        }
      }

      return null; // All completed
    } catch (error) {
      console.error('Error getting uncompleted understanding:', error);
      return null;
    }
  }

  async getUnderstandingVideoById(videoId) {
    const videos = await this.query('understandingVideos', {
      query: 'SELECT * FROM c WHERE c.video_id = @videoId',
      parameters: [{ name: '@videoId', value: String(videoId) }]
    });
    return videos.length > 0 ? videos[0] : null;
  }

  async createUnderstandingReport(reportData) {
    const report = {
      id: `${reportData.childphonenumber}_${reportData.videoId}_${Date.now()}`,
      ...reportData,
      datetime: new Date().toISOString()
    };
    return await this.createItem('understandingReports', report);
  }

  // Speaking methods
  async getUncompletedSpeakingExercises(phonenumber, grade) {
    try {
      // Get all speaking levels
      const levels = await this.query('speakingLevels', {
        query: 'SELECT * FROM c ORDER BY c.level_order ASC'
      });

      if (levels.length === 0) {
        return null;
      }

      // Get completed exercises for this user
      const completedQuery = {
        query: 'SELECT c.exerciseId FROM c WHERE c.childphonenumber = @phonenumber',
        parameters: [{ name: '@phonenumber', value: phonenumber }]
      };
      const completedReports = await this.query('speakingReports', completedQuery);
      const completedExerciseIds = completedReports.map(c => c.exerciseId);

      // Find first level with uncompleted exercises
      for (const level of levels) {
        const exercises = await this.query('speakingExercises', {
          query: 'SELECT * FROM c WHERE c.level_id = @levelId ORDER BY c.exercise_order ASC',
          parameters: [{ name: '@levelId', value: String(level.level_id) }]
        });

        const uncompletedExercise = exercises.find(e => !completedExerciseIds.includes(String(e.exercise_id)));
        
        if (uncompletedExercise) {
          return {
            ...uncompletedExercise,
            level: level
          };
        }
      }

      return null; // All completed
    } catch (error) {
      console.error('Error getting uncompleted speaking exercises:', error);
      return null;
    }
  }

  async getSpeakingExerciseById(exerciseId) {
    const exercises = await this.query('speakingExercises', {
      query: 'SELECT * FROM c WHERE c.exercise_id = @exerciseId',
      parameters: [{ name: '@exerciseId', value: String(exerciseId) }]
    });
    return exercises.length > 0 ? exercises[0] : null;
  }

  async createSpeakingReport(reportData) {
    const report = {
      id: `${reportData.childphonenumber}_${reportData.exerciseId}_${Date.now()}`,
      ...reportData,
      datetime: new Date().toISOString()
    };
    return await this.createItem('speakingReports', report);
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

