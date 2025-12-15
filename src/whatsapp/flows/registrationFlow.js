// Registration Flow - Based on reference Python implementation
const userStateService = require('../../server/services/userStateService');
const validationService = require('../../server/services/validationService');
const cosmosService = require('../../server/services/cosmosService');
const whatsappService = require('../services/whatsappService');

async function handleNew(userPhone) {
  try {
    // Check if this phone already has a child profile
    try {
      const existingChild = await cosmosService.getUserByPhone(userPhone);
      if (existingChild) {
        // Already registered – skip registration and go to menu
        await userStateService.updateTracker(userPhone, 'old');
        await whatsappService.sendMessage(
          userPhone,
          '👋 Welcome back to *LenoKids*! 🤖\n\n' +
          'We already have your profile, so you don\'t need to register again.\n\n' +
          'Let\'s jump straight into learning and games! 🎮📚'
        );
        await whatsappService.sendMenu(userPhone);
        return;
      }
    } catch (lookupErr) {
      // If lookup fails we still allow registration to continue
      console.warn('Error checking existing child in handleNew:', lookupErr.message);
    }

    // Welcome message with intro games mention
    await whatsappService.sendMessage(userPhone, 
      '👋 *Welcome to LenoKids!* \n\n' +
      'I\'m *Leno*, your friendly robot friend! 🤖\n\n' +
      'Let\'s start with some fun games to get to know each other! 🎮\n\n' +
      'Are you ready to play and learn? 🚀');
    
    // Small delay then send T&C
    setTimeout(async () => {
      await userStateService.updateTracker(userPhone, 't&c');
      // Send T&C message with website button (email address in message)
      await whatsappService.sendMessage(userPhone,
        '📋 *Terms & Conditions*\n\n' +
        'Before we continue, please review our Terms & Conditions on our website.\n\n' +
        'Email: info@lenokids.co.za\n\n' +
        'Do you agree to our Terms & Conditions?\n\n' +
        'Reply *Yes* to continue or *No* to contact support.');
    }, 2000);
  } catch (error) {
    console.error('Error in handleNew:', error);
    await whatsappService.sendMessage(userPhone, '🚫 Can\'t connect to database, please try again later');
  }
}

async function handleTandC(userPhone, messageLower) {
  try {
    if (messageLower === 'no' || messageLower.includes('no')) {
      await whatsappService.sendMessage(userPhone, 
        '🤖 If you have any questions or concerns, please do not hesitate to contact us here: info@lenokids.co.za');
      await userStateService.updateTracker(userPhone, 'new');
    } else if (messageLower === 'yes' || messageLower.includes('yes') || messageLower === 'y') {
      await userStateService.updateTracker(userPhone, 'name');
      await whatsappService.sendMessage(userPhone, '🤖 Great! Let\'s get started!\n\n1. What is your full name?');
    } else {
      // Handle incorrect input gracefully
      await whatsappService.sendMessage(userPhone, 
        '🤖 I didn\'t understand that. Please reply *Yes* to agree to our Terms & Conditions, or *No* to contact support.\n\n' +
        'Email: info@lenokids.co.za');
    }
  } catch (error) {
    console.error('Error in handleTandC:', error);
    await whatsappService.sendMessage(userPhone, 
      '🤖 I am working on fixing this issue, The service will be back soon! I apologize for any inconvenience 🙇‍♀️💌');
  }
}

async function handleName(userPhone, userMessage) {
  try {
    if (!validationService.isValidName(userMessage)) {
      await whatsappService.sendMessage(userPhone, '❌ Invalid name! Please enter a valid name (letters only).\n\n🤖 1. What is your full name?');
      return;
    }

    // Update or create child record
    const existing = await cosmosService.getUserByPhone(userPhone);
    if (existing) {
      await cosmosService.updateChild(userPhone, { name: userMessage });
    } else {
      await cosmosService.createChild({ phonenumber: userPhone, name: userMessage });
    }

    await userStateService.updateTracker(userPhone, 'surname');
    await whatsappService.sendMessage(userPhone, '🤖 2. What is your surname?');
  } catch (error) {
    console.error('Error in handleName:', error);
    await whatsappService.sendMessage(userPhone, 
      '🤖 I am working on fixing this issue, The service will be back soon! I apologize for any inconvenience 🙇‍♀️💌');
  }
}

async function handleSurname(userPhone, userMessage) {
  try {
    if (!validationService.isValidName(userMessage)) {
      await whatsappService.sendMessage(userPhone, '❌ Invalid surname! Please enter a valid surname (letters only).\n\n🤖 2. What is your surname?');
      return;
    }

    await cosmosService.updateChild(userPhone, { surname: userMessage });
    await userStateService.updateTracker(userPhone, 'age');
    await whatsappService.sendMessage(userPhone, '🤖 3. What is your age?');
  } catch (error) {
    console.error('Error in handleSurname:', error);
    await whatsappService.sendMessage(userPhone, 
      '🤖 I am working on fixing this issue, The service will be back soon! I apologize for any inconvenience 🙇‍♀️💌');
  }
}

async function handleAge(userPhone, userMessage) {
  try {
    const trimmed = (userMessage || '').trim();
    if (!validationService.isValidAge(trimmed)) {
      // Age invalid or outside allowed range 5–13
      await whatsappService.sendMessage(
        userPhone,
        '❌ That age does not fit our LenoKids program.\n\n' +
        'LenoKids is made for children aged *5 to 13*.\n\n' +
        'If you entered the age by mistake, please type it again as a number between 5 and 13.'
      );
      return;
    }

    const ageNum = parseInt(trimmed, 10);
    await cosmosService.updateChild(userPhone, { age: ageNum });
    await userStateService.updateTracker(userPhone, 'grade');
    await whatsappService.sendMessage(userPhone, 
      '🤖 4. What is your current grade?\n\n(You can type the grade number, e.g., 1, 2, 3, etc.)');
  } catch (error) {
    console.error('Error in handleAge:', error);
    await whatsappService.sendMessage(userPhone, 
      '🤖 I am working on fixing this issue, The service will be back soon! I apologize for any inconvenience 🙇‍♀️💌');
  }
}

async function handleGrade(userPhone, userMessage) {
  try {
    // Validate grade if it's a number
    const gradeNum = parseInt(userMessage);
    if (!isNaN(gradeNum) && (gradeNum < 0 || gradeNum > 12)) {
      await whatsappService.sendMessage(userPhone, '❌ Invalid grade! Please enter a grade between 0 and 12.\n\n🤖 4. What is your current grade?');
      return;
    }

    await cosmosService.updateChild(userPhone, { grade: userMessage || '1' });
    await userStateService.updateTracker(userPhone, 'school');
    await whatsappService.sendMessage(userPhone, '🤖 5. What is the name of your school?');
  } catch (error) {
    console.error('Error in handleGrade:', error);
    await whatsappService.sendMessage(userPhone, 
      '🤖 I am working on fixing this issue, The service will be back soon! I apologize for any inconvenience 🙇‍♀️💌');
  }
}

async function handleSchool(userPhone, userMessage) {
  try {
    if (!userMessage || userMessage.trim().length < 2) {
      await whatsappService.sendMessage(userPhone, '❌ Invalid school name! Please enter a valid school name.\n\n🤖 5. What is the name of your school?');
      return;
    }

    await cosmosService.updateChild(userPhone, { school: userMessage });
    await userStateService.updateTracker(userPhone, 'location');
    await whatsappService.sendMessage(userPhone, 
      '🤖 6. Where do you stay? (Please provide your City or Town)');
  } catch (error) {
    console.error('Error in handleSchool:', error);
    await whatsappService.sendMessage(userPhone, 
      '🤖 I am working on fixing this issue, The service will be back soon! I apologize for any inconvenience 🙇‍♀️💌');
  }
}

async function handleParentEmail(userPhone, userMessage) {
  try {
    // Parent email is optional, but if provided, validate it
    if (userMessage && userMessage.trim().length > 0) {
      if (!validationService.isValidEmail(userMessage)) {
        await whatsappService.sendMessage(userPhone, 
          '❌ Invalid email format! Please enter a valid email address or type *skip* to continue without email.\n\n🤖 7. Provide parent\'s email (Optional):');
        return;
      }
      await cosmosService.updateChild(userPhone, { parentemail: userMessage });
    }

    // Registration complete
    await userStateService.updateTracker(userPhone, 'old');
    await whatsappService.sendMessage(userPhone, 
      '🤖 Thank you for choosing LenoKids! We are going to play and learn about the world!! 📚🎉 \n\n' +
      'To stay updated with LenoKids, follow the LenoKids channel on WhatsApp. Please use this link to follow the channel: https://whatsapp.com/channel/0029Vadb7wsJ93wPo57huW0n');
    await whatsappService.sendMenu(userPhone);
  } catch (error) {
    console.error('Error in handleParentEmail:', error);
    await whatsappService.sendMessage(userPhone, 
      '🤖 I am working on fixing this issue, The service will be back soon! I apologize for any inconvenience 🙇‍♀️💌');
  }
}

async function handleLocation(userPhone, userMessage) {
  try {
    if (!userMessage || userMessage.trim().length < 2) {
      await whatsappService.sendMessage(userPhone, 
        '❌ Invalid location! Please provide your City or Town.\n\n🤖 6. Where do you stay? (Please provide your City or Town)');
      return;
    }

    await cosmosService.updateChild(userPhone, { location: userMessage });
    await userStateService.updateTracker(userPhone, 'parentemail');
    await whatsappService.sendMessage(userPhone, 
      '🤖 7. Provide parent\'s email (Optional):\n\n' +
      'If you don\'t have an email, you can type *skip* to continue.\n\n' +
      'If you need to create an email, use this link: https://support.google.com/mail/answer/56256?hl=en');
  } catch (error) {
    console.error('Error in handleLocation:', error);
    await whatsappService.sendMessage(userPhone, 
      '🤖 I am working on fixing this issue, The service will be back soon! I apologize for any inconvenience 🙇‍♀️💌');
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
  handleSurname,
  handleAge,
  handleGrade,
  handleSchool,
  handleParentEmail,
  handleLocation,
  handleUpdateProfile
};

