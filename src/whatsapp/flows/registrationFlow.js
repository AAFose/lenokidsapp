// Registration Flow - Based on reference Python implementation
const userStateService = require('../../server/services/userStateService');
const validationService = require('../../server/services/validationService');
const cosmosService = require('../../server/services/cosmosService');
const whatsappService = require('../services/whatsappService');

async function handleNew(userPhone) {
  try {
    await userStateService.updateTracker(userPhone, 't&c');
    // Send T&C message using template (similar to content_sid in reference)
    await whatsappService.sendTemplateMessage(userPhone, 'welcome_terms', {
      1: 'https://rb.gy/9gt1cp'
    });
  } catch (error) {
    console.error('Error in handleNew:', error);
    await whatsappService.sendMessage(userPhone, '🚫 Can\'t connect to database, please try again later');
  }
}

async function handleTandC(userPhone, messageLower) {
  try {
    if (messageLower === 'no') {
      await whatsappService.sendMessage(userPhone, 
        '🤖 If you have any questions or concern, please do not hesitate to contant us here: info@lenokids.co.za');
      await userStateService.updateTracker(userPhone, 'new');
    } else {
      await userStateService.updateTracker(userPhone, 'name');
      await whatsappService.sendMessage(userPhone, '🤖 1. What is your name?');
    }
  } catch (error) {
    console.error('Error in handleTandC:', error);
    await whatsappService.sendMessage(userPhone, 
      '🤖 I am working on fixing this issue, The service will be back soon! I appologize for any inconvinence 🙇‍♀️💌');
  }
}

async function handleName(userPhone, userMessage) {
  try {
    if (!validationService.isValidName(userMessage)) {
      await whatsappService.sendMessage(userPhone, 'Invalid name!!\n\n 1. What is your name?');
      return;
    }

    // Update or create child record
    const existing = await cosmosService.getUserByPhone(userPhone);
    if (existing) {
      await cosmosService.updateChild(userPhone, { name: userMessage });
    } else {
      await cosmosService.createChild({ phonenumber: userPhone, name: userMessage });
    }

    await userStateService.updateTracker(userPhone, 'age');
    await whatsappService.sendMessage(userPhone, '🤖 2. How old are you?');
  } catch (error) {
    console.error('Error in handleName:', error);
    await whatsappService.sendMessage(userPhone, 
      '🤖 I am working on fixing this issue, The service will be back soon! I appologize for any inconvinence 🙇‍♀️💌');
  }
}

async function handleAge(userPhone, userMessage) {
  try {
    if (!validationService.isValidAge(userMessage)) {
      await whatsappService.sendMessage(userPhone, 'Invalid age, enter a number only!!\n\n 1. How old are you??');
      return;
    }

    await userStateService.updateTracker(userPhone, 'grade');
    // Send grade selection template
    await whatsappService.sendTemplateMessage(userPhone, 'grade_selection', {});
  } catch (error) {
    console.error('Error in handleAge:', error);
    await whatsappService.sendMessage(userPhone, 
      '🤖 I am working on fixing this issue, The service will be back soon! I appologize for any inconvinence 🙇‍♀️💌');
  }
}

async function handleGrade(userPhone, userMessage) {
  try {
    // Update child with grade (defaulting to 1 as in reference)
    await cosmosService.updateChild(userPhone, { grade: '1' });
    await userStateService.updateTracker(userPhone, 'parentemail');
    await whatsappService.sendMessage(userPhone, 
      '🤖 4. Provide parent\'s email: \n\nIf you do have an email please use this link to create a email: https://support.google.com/mail/answer/56256?hl=en.');
  } catch (error) {
    console.error('Error in handleGrade:', error);
    await whatsappService.sendMessage(userPhone, 
      '🤖 I am working on fixing this issue, The service will be back soon! I appologize for any inconvinence 🙇‍♀️💌');
  }
}

async function handleParentEmail(userPhone, userMessage) {
  try {
    if (!validationService.isValidEmail(userMessage)) {
      await whatsappService.sendMessage(userPhone, 'Invalid email!!\n\n 1. Please enter correct email?');
      return;
    }

    await cosmosService.updateChild(userPhone, { parentemail: userMessage });
    await userStateService.updateTracker(userPhone, 'location');
    await whatsappService.sendMessage(userPhone, '🤖 5. Where do you stay?');
  } catch (error) {
    console.error('Error in handleParentEmail:', error);
    await whatsappService.sendMessage(userPhone, 
      '🤖 I am working on fixing this issue, The service will be back soon! I appologize for any inconvinence 🙇‍♀️💌');
  }
}

async function handleLocation(userPhone, userMessage) {
  try {
    await cosmosService.updateChild(userPhone, { location: userMessage });
    await userStateService.updateTracker(userPhone, 'old');
    await whatsappService.sendMessage(userPhone, 
      '🤖 Thank you for choosing Lenokids, We are going to play and learn about the world!! 📚🎉 \n\nTo stay updated with Lenokids follow the LenoKids channel on WhatsApp. Please use this link to follow the channel: https://whatsapp.com/channel/0029Vadb7wsJ93wPo57huW0n');
    await whatsappService.sendMenu(userPhone);
  } catch (error) {
    console.error('Error in handleLocation:', error);
    await whatsappService.sendMessage(userPhone, 
      '🤖 I am working on fixing this issue, The service will be back soon! I appologize for any inconvinence 🙇‍♀️💌');
  }
}

async function handleUpdateProfile(userPhone) {
  try {
    await userStateService.updateTracker(userPhone, 'name');
    await whatsappService.sendMessage(userPhone, '🤖 1. What is your name?');
  } catch (error) {
    console.error('Error in handleUpdateProfile:', error);
    await whatsappService.sendMessage(userPhone, 
      '🤖 I am working on fixing this issue, The service will be back soon! I appologize for any inconvinence 🙇‍♀️💌');
  }
}

module.exports = {
  handleNew,
  handleTandC,
  handleName,
  handleAge,
  handleGrade,
  handleParentEmail,
  handleLocation,
  handleUpdateProfile
};

