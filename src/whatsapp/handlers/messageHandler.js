// Main Message Handler - Based on reference Python implementation
const userStateService = require('../../server/services/userStateService');
const validationService = require('../../server/services/validationService');
const cosmosService = require('../../server/services/cosmosService');
const whatsappService = require('../services/whatsappService');
const messageFormatter = require('../utils/messageFormatter');
const registrationFlow = require('../flows/registrationFlow');
const classesGamesFlow = require('../flows/classesGamesFlow');
const storytellingFlow = require('../flows/storytellingFlow');
const handwritingFlow = require('../flows/handwritingFlow');
const defineFlow = require('../flows/defineFlow');
const spellingFlow = require('../flows/spellingFlow');
const understandingFlow = require('../flows/understandingFlow');
const speakingFlow = require('../flows/speakingFlow');

/**
 * Main generate_response method - similar to reference Python code
 * @param {Object} request - Request object with body/POST containing From and Message/Body
 * @param {Array} queryResults - Array with user state [step, substep, tracker]
 */
async function generate_response(request, queryResults) {
  try {
    // Extract phone number and message
    const userPhone = request.body?.From || request.POST?.From?.split(':')[1] || '';
    const userMessage = (request.body?.Message || request.POST?.Body || '').trim();

    if (!userPhone || !userMessage) {
      console.error('Missing phone number or message');
      return;
    }

    // Get user state (equivalent to query_results[0] in reference)
    const userState = queryResults && queryResults.length > 0 
      ? queryResults[0] 
      : await userStateService.getUserState(userPhone);

    const step = userState.step || 'menu';
    const substep = userState.substep || 'menu';
    const tracker = userState.tracker || '';

    console.log(`📨 Processing message from ${userPhone}: "${userMessage}" (Step: ${step}, Substep: ${substep}, Tracker: ${tracker})`);

    // Handle menu commands (hello, hey, hi, menu, 0, start)
    if (['hello', 'hey', 'hi', 'menu', '0', 'start'].includes(userMessage.toLowerCase()) && 
        !['new', 't&c', 'name', 'surname', 'location', 'grade', 'age', 'school', 'parentemail'].includes(tracker)) {
      
      // If it's a greeting and user is new, start registration
      if (['hello', 'hey', 'hi', 'start'].includes(userMessage.toLowerCase()) && step === 'menu' && !tracker) {
        await registrationFlow.handleNew(userPhone);
        return;
      }
      
      await userStateService.resetUserState(userPhone);
      await whatsappService.sendMenu(userPhone);
      return;
    }

    // Route based on step
    if (step === 'menu') {
      await handleMenuStep(userPhone, userMessage, tracker);
    } else if (step === 'class&games') {
      await classesGamesFlow.handle(userPhone, userMessage, substep, tracker);
    } else if (step === 'storytelling') {
      await storytellingFlow.handle(userPhone, userMessage, substep, tracker);
    } else if (step === 'handwriting') {
      await handwritingFlow.handle(userPhone, userMessage, substep, tracker);
    } else if (step === 'spelling') {
      await spellingFlow.handle(userPhone, userMessage, substep, tracker);
    } else if (step === 'understanding') {
      await understandingFlow.handle(userPhone, userMessage, substep, tracker);
    } else if (step === 'speaking') {
      await speakingFlow.handle(userPhone, userMessage, substep, tracker);
    } else if (step === 'define') {
      await defineFlow.handle(userPhone, userMessage);
    } else if (['quit', 'cancel', 'back', '0', 'no', 'menu'].includes(userMessage.toLowerCase())) {
      await userStateService.resetUserState(userPhone);
      await whatsappService.sendMenu(userPhone);
    }
  } catch (error) {
    console.error('Error in generate_response:', error);
    const userPhone = request.body?.From || request.POST?.From?.split(':')[1] || '';
    if (userPhone) {
      await whatsappService.sendMessage(userPhone, '❌ Sorry, I encountered an error. Please try again.');
    }
  }
}

/**
 * Handle menu step
 */
async function handleMenuStep(userPhone, userMessage, tracker) {
  const messageLower = userMessage.toLowerCase();

  // Registration flow
  if (tracker === 'new') {
    await registrationFlow.handleNew(userPhone);
  } else if (tracker === 't&c') {
    await registrationFlow.handleTandC(userPhone, messageLower);
  } else if (tracker === 'name') {
    await registrationFlow.handleName(userPhone, userMessage);
  } else if (tracker === 'surname') {
    await registrationFlow.handleSurname(userPhone, userMessage);
  } else if (tracker === 'age') {
    await registrationFlow.handleAge(userPhone, userMessage);
  } else if (tracker === 'grade') {
    await registrationFlow.handleGrade(userPhone, userMessage);
  } else if (tracker === 'school') {
    await registrationFlow.handleSchool(userPhone, userMessage);
  } else if (tracker === 'location') {
    await registrationFlow.handleLocation(userPhone, userMessage);
  } else if (tracker === 'parentemail') {
    // Handle skip for optional email
    if (messageLower === 'skip' || messageLower === 'no' || messageLower === 'n') {
      await registrationFlow.handleParentEmail(userPhone, '');
    } else {
      await registrationFlow.handleParentEmail(userPhone, userMessage);
    }
  } else if (messageLower === '#u') {
    await registrationFlow.handleUpdateProfile(userPhone);
  } else if (messageLower === '#s') {
    await whatsappService.sendMessage(userPhone, 
      'Please following this link to learn about Lenokids Premiums and to make a payment: https://lenokids.co.za/pricing/');
  } else if (messageLower === '1') {
    // Classes
    await classesGamesFlow.handleMenuOption1(userPhone);
  } else if (messageLower === '2') {
    // Games - redirect to classes/games for now (can be separated later)
    await classesGamesFlow.handleMenuOption1(userPhone);
  } else if (messageLower === '3') {
    // Storytelling
    await storytellingFlow.handleMenuOption2(userPhone);
  } else if (messageLower === '4') {
    // Handwriting - redirect to website
    await handwritingFlow.handleMenuOption3(userPhone);
  } else if (messageLower === '5') {
    // Spelling
    await spellingFlow.handleMenuOption5(userPhone);
  } else if (messageLower === '6') {
    // Speaking
    await speakingFlow.handleMenuOption7(userPhone);
  } else if (messageLower === '7') {
    // Understanding
    await understandingFlow.handleMenuOption6(userPhone);
  } else if (messageLower.startsWith('df ')) {
    // Dictionary command (keep for backward compatibility)
    await defineFlow.handleDefineCommand(userPhone, userMessage);
  } else {
    await whatsappService.sendMessage(userPhone, 
      `🤔 I didn't understand that. Let me show you the menu again:\n\n${messageFormatter.formatMainMenu()}`);
  }
}

module.exports = {
  generate_response
};

