// Classes & Games Flow - Based on reference Python implementation
const userStateService = require('../../server/services/userStateService');
const cosmosService = require('../../server/services/cosmosService');
const whatsappService = require('../services/whatsappService');

async function handleMenuOption1(userPhone) {
  try {
    // Get user's grade
    const child = await cosmosService.getUserByPhone(userPhone);
    if (!child || !child.grade) {
      await whatsappService.sendMessage(userPhone, 
        '🤖 Please complete your registration first. Type *menu* to start.');
      return;
    }

    // Check for uncompleted class
    const uncompletedClass = await cosmosService.getUncompletedClass(userPhone, child.grade);
    
    // Check subscription/trial status
    const access = await cosmosService.getUserAccessToService(userPhone, 'classes and games');
    
    if (!uncompletedClass) {
      await whatsappService.sendTemplateMessage(userPhone, 'no_more_classes', {});
      return;
    }

    if (!access) {
      // New user - create trial access
      await cosmosService.createUserAccessToService({
        phonenumber: userPhone,
        service: 'classes and games',
        on_trail: 1
      });
      await cosmosService.createUserAccessToService({
        phonenumber: userPhone,
        service: 'story telling',
        on_trail: 1
      });
      await cosmosService.createUserAccessToService({
        phonenumber: userPhone,
        service: 'handwritting',
        on_trail: 1
      });
    }

    // Check subscription and limits
    const subscription = await cosmosService.getUserSubscription(userPhone);
    const currentMonth = new Date().toISOString().substring(0, 7); // YYYY-MM
    const contentCount = await cosmosService.getUserContentCount(userPhone, 'classes and games', currentMonth);

    if (subscription) {
      const limit = subscription.story_limit || 10; // Default limit
      if (contentCount && contentCount.content_count >= limit) {
        await whatsappService.sendMessage(userPhone, 
          '🙇‍♀️ Your Classes and Games access limit reached for the current month. \n\nPlease visit: https://lenokids.co.za/pricing/ \n\nAsk your parent to assist you :)');
        return;
      }
    } else if (access && access.on_trail <= 0) {
      await whatsappService.sendMessage(userPhone, 
        '🙇‍♀️ Sorry kiddo, Your trail has ended, to access content, please visit: https://lenokids.co.za/pricing/ \n\nAsk your parent to assist you :)');
      return;
    }

    // Start classes & games flow
    await userStateService.updateStepAndSubstep(userPhone, 'class&games', 'subject');
    await whatsappService.sendTemplateMessage(userPhone, 'class_selection', {});
  } catch (error) {
    console.error('Error in handleMenuOption1:', error);
    await whatsappService.sendMessage(userPhone, 
      '🤖 I am working on fixing this issue, The service will be back soon! I appologize for any inconvinence 🙇‍♀️💌');
  }
}

async function handle(userPhone, userMessage, substep, tracker) {
  if (substep === 'subject') {
    await handleSubject(userPhone);
  } else if (substep === 'class') {
    await handleClass(userPhone, userMessage);
  } else if (substep === 'question') {
    await handleQuestion(userPhone, userMessage, tracker);
  }
}

async function handleSubject(userPhone) {
  try {
    const child = await cosmosService.getUserByPhone(userPhone);
    const uncompletedClass = await cosmosService.getUncompletedClass(userPhone, child.grade);
    
    if (!uncompletedClass) {
      await whatsappService.sendTemplateMessage(userPhone, 'no_more_classes', {});
      return;
    }

    await userStateService.updateAll(userPhone, 'class&games', 'class', uncompletedClass.idclass);
    
    // Send class message with subject, topic, classlink
    await whatsappService.sendTemplateMessage(userPhone, 'class_info', {
      1: uncompletedClass.subject,
      2: uncompletedClass.topic,
      3: uncompletedClass.classlink
    });
  } catch (error) {
    console.error('Error in handleSubject:', error);
    await whatsappService.sendMessage(userPhone, 'ERROR');
  }
}

async function handleClass(userPhone, userMessage) {
  try {
    if (userMessage.toLowerCase() !== 'yes') {
      await whatsappService.sendMessage(userPhone, 
        'Did you watch the video?\n\n📌 Reply with a YES if you have watched the vidoe.');
      return;
    }

    const userState = await userStateService.getUserState(userPhone);
    const classId = userState.tracker;
    const classData = await cosmosService.getClassById(classId);

    if (!classData || !classData.quiz) {
      // No quiz - send game link
      if (classData && classData.gamelink) {
        await whatsappService.sendTemplateMessage(userPhone, 'game_link', {
          1: classData.gamelink
        });
        await cosmosService.createReport({
          childphonenumber: userPhone,
          idclass: classId,
          topic: classData.topic
        });
      } else {
        await whatsappService.sendMessage(userPhone, 
          'Today\'s topic does not have tests and games.🙏 Thank you for taking your time to watch the video. \n\nSee you tommorow!');
      }
      await userStateService.resetUserState(userPhone);
      await whatsappService.sendMenu(userPhone);
      return;
    }

    // Parse quiz JSON
    const quiz = typeof classData.quiz === 'string' ? JSON.parse(classData.quiz) : classData.quiz;
    const firstQuestion = quiz['1'] || (Array.isArray(quiz) ? quiz[0] : null);
    
    if (!firstQuestion) {
      await whatsappService.sendMessage(userPhone, 'No quiz available for this class.');
      return;
    }

    const questionData = typeof firstQuestion === 'string' ? JSON.parse(firstQuestion) : firstQuestion;
    const answer = questionData.Answer || questionData.answer;

    await userStateService.updateAll(userPhone, 'class&games', 'question', `${classId}.1.${answer}`);
    await sendQuestion(userPhone, questionData);
  } catch (error) {
    console.error('Error in handleClass:', error);
    await whatsappService.sendMessage(userPhone, 'ERROR');
  }
}

async function handleQuestion(userPhone, userMessage, tracker) {
  try {
    const parts = tracker.split('.');
    const classId = parts[0];
    const questionNumber = parseInt(parts[1]);
    const correctAnswer = parts[2].toLowerCase();

    const userAnswer = userMessage.toLowerCase();

    if (userAnswer === 'next') {
      await handleNextQuestion(userPhone, classId, questionNumber);
      return;
    }

    // Check answer
    if (userAnswer.includes(correctAnswer) && userAnswer !== 'next') {
      await whatsappService.sendTemplateMessage(userPhone, 'correct_answer', {
        1: 'welldone1' // Random welldone image
      });
    } else if (userAnswer !== correctAnswer && userAnswer !== 'next') {
      await whatsappService.sendTemplateMessage(userPhone, 'incorrect_answer', {
        1: correctAnswer.toUpperCase()
      });
    }

    // Wait a bit before asking if they want to continue
    await new Promise(resolve => setTimeout(resolve, 3000));
  } catch (error) {
    console.error('Error in handleQuestion:', error);
    await whatsappService.sendMessage(userPhone, 'ERROR');
  }
}

async function handleNextQuestion(userPhone, classId, questionNumber) {
  try {
    const classData = await cosmosService.getClassById(classId);
    if (!classData || !classData.quiz) {
      await whatsappService.sendMessage(userPhone, 'No more questions.');
      return;
    }

    const quiz = typeof classData.quiz === 'string' ? JSON.parse(classData.quiz) : classData.quiz;
    const quizObj = Array.isArray(quiz) ? quiz[0] : quiz;
    const keys = Object.keys(quizObj);
    const nextQuestionNum = questionNumber + 1;

    if (keys.length > questionNumber) {
      const nextQuestionKey = keys[questionNumber]; // 0-indexed, so questionNumber is next
      const nextQuestion = quizObj[nextQuestionKey];
      const questionData = typeof nextQuestion === 'string' ? JSON.parse(nextQuestion) : nextQuestion;
      const answer = questionData.answer || questionData.Answer;

      await userStateService.updateTracker(userPhone, `${classId}.${nextQuestionNum}.${answer}`);
      await sendQuestion(userPhone, questionData);
    } else {
      // Quiz complete - send game link
      await userStateService.resetUserState(userPhone);
      if (classData.gamelink) {
        await whatsappService.sendTemplateMessage(userPhone, 'game_link', {
          1: classData.gamelink
        });
      }
      await cosmosService.createReport({
        childphonenumber: userPhone,
        idclass: classId,
        topic: classData.topic
      });
      await whatsappService.sendMenu(userPhone);
    }
  } catch (error) {
    console.error('Error in handleNextQuestion:', error);
    await whatsappService.sendMessage(userPhone, 'ERROR');
  }
}

async function sendQuestion(userPhone, questionData) {
  try {
    if (questionData.type === 'multiplechoice') {
      const questionBot = {
        1: questionData.question
      };
      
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
      if (questionData.hint) {
        message += `\n\nHINT: ${questionData.hint}`;
      }
      await whatsappService.sendMessage(userPhone, message);
    } else if (questionData.type === 'labeling') {
      let message = `📝 ${questionData.question}`;
      if (questionData.hint) {
        message += `\n\nHINT: ${questionData.hint}`;
      }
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
  handleMenuOption1,
  handle
};

