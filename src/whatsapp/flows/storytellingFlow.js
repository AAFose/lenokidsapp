// Storytelling Flow - Based on reference Python implementation
const userStateService = require('../../server/services/userStateService');
const cosmosService = require('../../server/services/cosmosService');
const whatsappService = require('../services/whatsappService');

async function handleMenuOption2(userPhone) {
  try {
    const child = await cosmosService.getUserByPhone(userPhone);
    if (!child || !child.grade) {
      await whatsappService.sendMessage(userPhone, 
        '🤖 Please complete your registration first. Type *menu* to start.');
      return;
    }

    const uncompletedStory = await cosmosService.getUncompletedStorytelling(userPhone, child.grade);
    
    if (!uncompletedStory) {
      await whatsappService.sendMessage(userPhone, 
        '🅢🅣🅡🅞🅝🅖 🅣🅔🅛🅛🅘🅝🅖\n\n🙇‍♀️ Sorry kiddo, I am current creating a topic, \nI appologize for any inconvinence, I will inform you when I am done. \n\n📌 Type 0 to return to 🏡menu');
      return;
    }

    await userStateService.updateStepAndSubstep(userPhone, 'storytelling', 'yes');
    await whatsappService.sendTemplateMessage(userPhone, 'storytelling_ready', {});
  } catch (error) {
    console.error('Error in handleMenuOption2:', error);
    await whatsappService.sendMessage(userPhone, 
      '🤖 I am working on fixing this issue, The service will be back soon! I appologize for any inconvinence 🙇‍♀️💌');
  }
}

async function handle(userPhone, userMessage, substep, tracker) {
  if (substep === 'yes') {
    await handleYes(userPhone, userMessage);
  } else if (substep === 'start') {
    await handleStart(userPhone, userMessage, tracker);
  } else if (substep === 'question') {
    await handleQuestion(userPhone, userMessage, tracker);
  }
}

async function handleYes(userPhone, userMessage) {
  try {
    if (userMessage.toLowerCase() !== 'yes') {
      await whatsappService.sendMessage(userPhone, 
        '🤖 Ready when you are 😁. 📌 Reply with YES when you are ready for Story Telling 📖.');
      return;
    }

    const child = await cosmosService.getUserByPhone(userPhone);
    const uncompletedStory = await cosmosService.getUncompletedStorytelling(userPhone, child.grade);
    
    if (!uncompletedStory) {
      return;
    }

    await userStateService.updateAll(userPhone, 'storytelling', 'start', uncompletedStory.idstorytelling);
    await whatsappService.sendTemplateMessage(userPhone, 'story_url', {
      1: uncompletedStory.url_story
    });
  } catch (error) {
    console.error('Error in handleYes:', error);
    await whatsappService.sendMessage(userPhone, 'ERROR');
  }
}

async function handleStart(userPhone, userMessage, tracker) {
  try {
    if (userMessage.toLowerCase() !== 'yes') {
      await whatsappService.sendMessage(userPhone, 
        '🤖 Ready when you are 😁. 🙏 Please reply with YES when you are ready for a quiz!');
      return;
    }

    const storytelling = await cosmosService.getStorytellingById(tracker);
    if (!storytelling || !storytelling.quiz) {
      await whatsappService.sendMessage(userPhone, 
        '🤖 Thank you for your time, see you in the next class 🤗🙌');
      await userStateService.resetUserState(userPhone);
      await whatsappService.sendMenu(userPhone);
      return;
    }

    const quiz = typeof storytelling.quiz === 'string' ? JSON.parse(storytelling.quiz) : storytelling.quiz;
    const firstQuestion = quiz['1'] || (Array.isArray(quiz) ? quiz[0] : null);
    
    if (!firstQuestion) {
      await whatsappService.sendMessage(userPhone, 'No quiz available.');
      return;
    }

    const questionData = typeof firstQuestion === 'string' ? JSON.parse(firstQuestion) : firstQuestion;
    const answer = questionData.Answer || questionData.answer;

    await userStateService.updateAll(userPhone, 'storytelling', 'question', `${tracker}.1.${answer}`);
    await sendQuestion(userPhone, questionData);
  } catch (error) {
    console.error('Error in handleStart:', error);
    await whatsappService.sendMessage(userPhone, 'ERROR');
  }
}

async function handleQuestion(userPhone, userMessage, tracker) {
  try {
    const parts = tracker.split('.');
    const storyId = parts[0];
    const questionNumber = parseInt(parts[1]);
    const correctAnswer = parts[2].toLowerCase();

    const userAnswer = userMessage.toLowerCase();

    if (userAnswer === 'next') {
      await handleNextQuestion(userPhone, storyId, questionNumber);
      return;
    }

    // Check answer
    if (userAnswer.includes(correctAnswer) && userAnswer !== 'next') {
      await whatsappService.sendTemplateMessage(userPhone, 'correct_answer', {
        1: 'welldone1'
      });
    } else if (userAnswer !== correctAnswer && userAnswer !== 'next') {
      await whatsappService.sendTemplateMessage(userPhone, 'incorrect_answer', {
        1: correctAnswer.toUpperCase()
      });
    }

    await new Promise(resolve => setTimeout(resolve, 3000));
  } catch (error) {
    console.error('Error in handleQuestion:', error);
    await whatsappService.sendMessage(userPhone, 'ERROR');
  }
}

async function handleNextQuestion(userPhone, storyId, questionNumber) {
  try {
    const storytelling = await cosmosService.getStorytellingById(storyId);
    if (!storytelling || !storytelling.quiz) {
      await completeStorytelling(userPhone, storyId, storytelling?.topic);
      return;
    }

    const quiz = typeof storytelling.quiz === 'string' ? JSON.parse(storytelling.quiz) : storytelling.quiz;
    const quizObj = Array.isArray(quiz) ? quiz[0] : quiz;
    const keys = Object.keys(quizObj);
    const nextQuestionNum = questionNumber + 1;

    if (keys.length > questionNumber) {
      const nextQuestionKey = keys[questionNumber];
      const nextQuestion = quizObj[nextQuestionKey];
      const questionData = typeof nextQuestion === 'string' ? JSON.parse(nextQuestion) : nextQuestion;
      const answer = questionData.answer || questionData.Answer;

      await userStateService.updateTracker(userPhone, `${storyId}.${nextQuestionNum}.${answer}`);
      await sendQuestion(userPhone, questionData);
    } else {
      await completeStorytelling(userPhone, storyId, storytelling.topic);
    }
  } catch (error) {
    console.error('Error in handleNextQuestion:', error);
    await whatsappService.sendMessage(userPhone, 'ERROR');
  }
}

async function completeStorytelling(userPhone, storyId, topic) {
  try {
    await userStateService.resetUserState(userPhone);
    await whatsappService.sendTemplateMessage(userPhone, 'storytelling_complete', {});
    await cosmosService.createStorytellingReport({
      childphonenumber: userPhone,
      idstorytelling: storyId,
      topic: topic || ''
    });
  } catch (error) {
    console.error('Error completing storytelling:', error);
  }
}

async function sendQuestion(userPhone, questionData) {
  try {
    if (questionData.type === 'multiplechoice') {
      const questionBot = { 1: questionData.question };
      const options = questionData.options || [];
      for (let i = 0; i < Math.min(options.length, 4); i++) {
        questionBot[i + 2] = options[i];
      }
      if (Object.keys(questionBot).length === 2) {
        questionBot[3] = "3. I don't no";
      }
      await whatsappService.sendTemplateMessage(userPhone, 'multiple_choice_question', questionBot);
    } else if (questionData.type === 'fillin') {
      let message = `📝 Fill in the missing word:\n${questionData.question}`;
      if (questionData.hint) message += `\n\nHINT: ${questionData.hint}`;
      await whatsappService.sendMessage(userPhone, message);
    } else if (questionData.type === 'labeling') {
      let message = `📝 ${questionData.question}`;
      if (questionData.hint) message += `\n\nHINT: ${questionData.hint}`;
      if (questionData.image) {
        await whatsappService.sendImage(userPhone, questionData.image, message);
      } else {
        await whatsappService.sendMessage(userPhone, message);
      }
    }
  } catch (error) {
    console.error('Error sending question:', error);
    throw error;
  }
}

module.exports = {
  handleMenuOption2,
  handle
};

