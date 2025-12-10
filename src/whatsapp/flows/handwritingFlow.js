// Handwriting Flow - Based on reference Python implementation
const userStateService = require('../../server/services/userStateService');
const cosmosService = require('../../server/services/cosmosService');
const whatsappService = require('../services/whatsappService');

async function handleMenuOption3(userPhone) {
  try {
    const uncompletedHandwriting = await cosmosService.getUncompletedHandwriting(userPhone);
    
    if (!uncompletedHandwriting) {
      await whatsappService.sendMessage(userPhone, 
        '🅗🅐🅝🅓 🅦🅡🅘🅣🅘🅝🅖\n\n🤖 Sorry kiddo, I am current creating a topic, \nI appologize for any inconvinence, I will inform you when I am done. \n\n📌 Type 0 to return to 🏡menu');
      return;
    }

    await userStateService.updateStepAndSubstep(userPhone, 'handwriting', 'yes');
    await whatsappService.sendTemplateMessage(userPhone, 'handwriting_ready', {});
  } catch (error) {
    console.error('Error in handleMenuOption3:', error);
    await whatsappService.sendMessage(userPhone, 
      '🤖 I am working on fixing this issue, The service will be back soon! I appologize for any inconvinence 🙇‍♀️💌');
  }
}

async function handle(userPhone, userMessage, substep, tracker) {
  if (substep === 'yes') {
    await handleYes(userPhone, userMessage);
  } else if (substep === 'video') {
    await handleVideo(userPhone, userMessage, tracker);
  } else if (substep === 'continue') {
    await handleContinue(userPhone, userMessage);
  }
}

async function handleYes(userPhone, userMessage) {
  try {
    if (userMessage.toLowerCase() !== 'yes') {
      await whatsappService.sendMessage(userPhone, 
        '🤖 Ready when you are 😁. 📌 Reply with YES when you are ready!');
      return;
    }

    const uncompletedHandwriting = await cosmosService.getUncompletedHandwriting(userPhone);
    if (!uncompletedHandwriting) {
      await whatsappService.sendMessage(userPhone, 
        '🤖 Sorry kiddo, I do not have a handwriting topic at the moment.');
      await userStateService.resetUserState(userPhone);
      await whatsappService.sendMenu(userPhone);
      return;
    }

    await userStateService.updateAll(userPhone, 'handwriting', 'video', uncompletedHandwriting.idhandwriting);
    await whatsappService.sendMessage(userPhone, 
      `✍🏽 Today we are going to write *${uncompletedHandwriting.topic}*.\n\n🎮 Start your writing game.\nClick this link to start: ${uncompletedHandwriting.url_game}.\n\n📌 When you are done playing the game, reply with a YES 👍`);
  } catch (error) {
    console.error('Error in handleYes:', error);
    await whatsappService.sendMessage(userPhone, 'ERROR');
  }
}

async function handleVideo(userPhone, userMessage, tracker) {
  try {
    if (userMessage.toLowerCase() !== 'yes') {
      await whatsappService.sendMessage(userPhone, 
        '📌 When you are done playing the game, reply with a YES 👍');
      return;
    }

    // Handle image submission would go here
    // For now, complete the flow
    const handwriting = await cosmosService.getItem('handwriting', tracker, 'default');
    await cosmosService.createHandwritingReport({
      childphonenumber: userPhone,
      idhandwriting: tracker,
      topic: handwriting?.topic || ''
    });
    
    await userStateService.resetUserState(userPhone);
    await whatsappService.sendMessage(userPhone, 
      '🤖 Great job! Your handwriting has been recorded. Keep practicing! 💪');
    await whatsappService.sendMenu(userPhone);
  } catch (error) {
    console.error('Error in handleVideo:', error);
    await whatsappService.sendMessage(userPhone, 'ERROR');
  }
}

async function handleContinue(userPhone, userMessage) {
  try {
    if (userMessage.toLowerCase() === 'yes' || userMessage.toLowerCase() === 'y') {
      await sendHandwritingTopic(userPhone);
    } else if (userMessage.toLowerCase() === 'no' || userMessage.toLowerCase() === 'n') {
      await userStateService.resetUserState(userPhone);
      await whatsappService.sendMenu(userPhone);
    } else {
      await whatsappService.sendMessage(userPhone, 
        '🤖 Do you want to cotinue?, 📌 Reply with YES or NO');
    }
  } catch (error) {
    console.error('Error in handleContinue:', error);
    await whatsappService.sendMessage(userPhone, 'ERROR');
  }
}

async function sendHandwritingTopic(userPhone) {
  try {
    const uncompletedHandwriting = await cosmosService.getUncompletedHandwriting(userPhone);
    
    if (!uncompletedHandwriting) {
      await whatsappService.sendMessage(userPhone, 
        '🤖 Sorry kiddo, I do not have a handwriting topic at the moment, I will create a topic, when I am done I will let you. See you soon! 💌');
      await userStateService.resetUserState(userPhone);
      await whatsappService.sendMenu(userPhone);
      return;
    }

    await userStateService.updateAll(userPhone, 'handwriting', 'video', uncompletedHandwriting.idhandwriting);
    await whatsappService.sendMessage(userPhone, 
      `✍🏽 Today we are going to write *${uncompletedHandwriting.topic}*.\n\n🎮 Start your writing game.\nClick this link to start: ${uncompletedHandwriting.url_game}.\n\n📌 When you are done playing the game, reply with a YES 👍`);
  } catch (error) {
    console.error('Error in sendHandwritingTopic:', error);
    await whatsappService.sendMessage(userPhone, 'ERROR');
  }
}

module.exports = {
  handleMenuOption3,
  handle
};

