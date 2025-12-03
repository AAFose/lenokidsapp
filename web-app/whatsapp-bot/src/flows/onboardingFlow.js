// whatsapp-bot/src/flows/onboardingFlow.js
class OnboardingFlow {
    constructor(session) {
      this.session = session;
      this.steps = ['welcome', 'get_name', 'get_age', 'get_grade', 'complete'];
      this.currentStep = 0;
    }
  
    async handleMessage(message) {
      switch(this.steps[this.currentStep]) {
        case 'welcome':
          await this.sendWelcome();
          break;
        case 'get_name':
          await this.saveName(message);
          break;
        // ... other steps
      }
    }
  }