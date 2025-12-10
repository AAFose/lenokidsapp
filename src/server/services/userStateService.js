// User State Service - Manages WhatsApp user state (modetable equivalent)
const cosmosService = require('./cosmosService');

class UserStateService {
  // Get user state (step, substep, tracker)
  async getUserState(phonenumber) {
    try {
      const state = await cosmosService.getItem('userStates', phonenumber, phonenumber);
      if (!state) {
        // Return default state for new users
        return {
          phonenumber,
          step: 'menu',
          substep: 'menu',
          tracker: '',
          createdAt: new Date().toISOString()
        };
      }
      return state;
    } catch (error) {
      console.error('Error getting user state:', error);
      throw error;
    }
  }

  // Update user state
  async updateUserState(phonenumber, updates) {
    try {
      const existing = await this.getUserState(phonenumber);
      const updated = {
        ...existing,
        ...updates,
        updatedAt: new Date().toISOString()
      };
      
      // If it's a new user, create the state
      if (!existing.phonenumber || existing.phonenumber !== phonenumber) {
        updated.phonenumber = phonenumber;
        updated.createdAt = new Date().toISOString();
        return await cosmosService.createItem('userStates', updated);
      } else {
        return await cosmosService.updateItem('userStates', phonenumber, phonenumber, updated);
      }
    } catch (error) {
      console.error('Error updating user state:', error);
      throw error;
    }
  }

  // Reset user state to menu
  async resetUserState(phonenumber) {
    return await this.updateUserState(phonenumber, {
      step: 'menu',
      substep: 'menu',
      tracker: ''
    });
  }

  // Update step
  async updateStep(phonenumber, step) {
    return await this.updateUserState(phonenumber, { step });
  }

  // Update substep
  async updateSubstep(phonenumber, substep) {
    return await this.updateUserState(phonenumber, { substep });
  }

  // Update tracker
  async updateTracker(phonenumber, tracker) {
    return await this.updateUserState(phonenumber, { tracker });
  }

  // Update step and substep together
  async updateStepAndSubstep(phonenumber, step, substep) {
    return await this.updateUserState(phonenumber, { step, substep });
  }

  // Update step, substep, and tracker together
  async updateAll(phonenumber, step, substep, tracker) {
    return await this.updateUserState(phonenumber, { step, substep, tracker });
  }
}

module.exports = new UserStateService();

