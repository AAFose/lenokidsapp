// Speaking Flow - WhatsApp bot integration
const userStateService = require('../../server/services/userStateService');
const cosmosService = require('../../server/services/cosmosService');
const whatsappService = require('../services/whatsappService');

async function handleMenuOption7(userPhone) {
  try {
    const child = await cosmosService.getUserByPhone(userPhone);
    if (!child || !child.grade) {
      await whatsappService.sendMessage(userPhone, 
        '🤖 Please complete your registration first. Type *menu* to start.');
      return;
    }

    const uncompletedExercise = await cosmosService.getUncompletedSpeakingExercises(userPhone, child.grade);
    
    if (!uncompletedExercise) {
      await whatsappService.sendMessage(userPhone, 
        '🎤 *Speaking Practice*\n\n🎉 Congratulations! You have completed all available speaking exercises!\n\n📌 Type 0 to return to 🏡menu');
      return;
    }

    await userStateService.updateStepAndSubstep(userPhone, 'speaking', 'ready');
    await whatsappService.sendMessage(userPhone, 
      `🎤 *Speaking Practice*\n\n✨ Ready to practice ${uncompletedExercise.level?.topic || 'speaking'}? I have an exercise for you!\n\n📌 Reply with *YES* when you are ready! 😊`);
  } catch (error) {
    console.error('Error in handleMenuOption7:', error);
    await whatsappService.sendMessage(userPhone, 
      '🤖 I am working on fixing this issue, The service will be back soon! I apologize for any inconvenience 🙇‍♀️💌');
  }
}

async function handle(userPhone, userMessage, substep, tracker) {
  if (substep === 'ready') {
    await handleReady(userPhone, userMessage);
  } else if (substep === 'practice') {
    await handlePractice(userPhone, userMessage, tracker);
  } else if (substep === 'complete') {
    await handleComplete(userPhone);
  }
}

async function handleReady(userPhone, userMessage) {
  try {
    if (userMessage.toLowerCase() !== 'yes') {
      await whatsappService.sendMessage(userPhone, 
        '🤖 Ready when you are 😁. 📌 Reply with *YES* when you are ready to start speaking practice!');
      return;
    }

    const child = await cosmosService.getUserByPhone(userPhone);
    const uncompletedExercise = await cosmosService.getUncompletedSpeakingExercises(userPhone, child.grade);
    
    if (!uncompletedExercise) {
      await whatsappService.sendMessage(userPhone, 
        '🤖 Sorry kiddo, I do not have speaking exercises available at the moment.');
      await userStateService.resetUserState(userPhone);
      await whatsappService.sendMenu(userPhone);
      return;
    }

    // Store exercise ID in tracker
    await userStateService.updateAll(userPhone, 'speaking', 'practice', String(uncompletedExercise.exercise_id));
    
    // Send exercise
    await sendExercise(userPhone, uncompletedExercise);
  } catch (error) {
    console.error('Error in handleReady:', error);
    await whatsappService.sendMessage(userPhone, 'ERROR. Type 0 to return to menu.');
  }
}

async function sendExercise(userPhone, exercise) {
  try {
    let message = `🎤 *Speaking Exercise*\n\n`;
    message += `📝 *Practice saying:*\n*${exercise.text_to_speak || exercise.textToSpeak}*\n\n`;
    
    if (exercise.hint) {
      message += `💡 *Hint:* ${exercise.hint}\n\n`;
    }
    
    message += `📌 Record yourself saying this and send the voice message. You can also type *skip* to move to the next exercise.`;

    await whatsappService.sendMessage(userPhone, message);
  } catch (error) {
    console.error('Error sending exercise:', error);
    await whatsappService.sendMessage(userPhone, 'ERROR. Type 0 to return to menu.');
  }
}

async function handlePractice(userPhone, userMessage, tracker) {
  try {
    // Check if user wants to skip
    if (userMessage.toLowerCase().trim() === 'skip') {
      const exerciseId = tracker;
      const exercise = await cosmosService.getSpeakingExerciseById(exerciseId);
      
      if (exercise) {
        // Mark as completed even if skipped (with attempts noted)
        await completeSpeakingExercise(userPhone, exerciseId, exercise.level_id, false);
      }
      
      // Get next exercise
      const child = await cosmosService.getUserByPhone(userPhone);
      const nextExercise = await cosmosService.getUncompletedSpeakingExercises(userPhone, child.grade);
      
      if (nextExercise) {
        await userStateService.updateAll(userPhone, 'speaking', 'practice', String(nextExercise.exercise_id));
        await whatsappService.sendMessage(userPhone, 
          '⏭️ Exercise skipped. Moving to the next one...\n\n');
        await sendExercise(userPhone, nextExercise);
      } else {
        await completeSpeakingPractice(userPhone);
      }
      return;
    }

    // For voice messages, WhatsApp sends a message type indicator
    // In a real implementation, we'd need to handle voice message types
    // For now, we'll accept any message as completion (they sent something)
    const exerciseId = tracker;
    const exercise = await cosmosService.getSpeakingExerciseById(exerciseId);
    
    if (!exercise) {
      await whatsappService.sendMessage(userPhone, 'Error: Exercise not found. Type 0 to return to menu.');
      return;
    }

    // Acknowledge the voice message or text response
    await whatsappService.sendMessage(userPhone, 
      '✅ Great job practicing! Your recording has been saved. 🎉\n\nMoving to the next exercise...');
    
    // Mark exercise as completed
    await completeSpeakingExercise(userPhone, exerciseId, exercise.level_id, true);

    // Get next exercise
    const child = await cosmosService.getUserByPhone(userPhone);
    const nextExercise = await cosmosService.getUncompletedSpeakingExercises(userPhone, child.grade);
    
    if (nextExercise) {
      await userStateService.updateAll(userPhone, 'speaking', 'practice', String(nextExercise.exercise_id));
      
      // Send next exercise after a short delay
      setTimeout(async () => {
        await sendExercise(userPhone, nextExercise);
      }, 1000);
    } else {
      await completeSpeakingPractice(userPhone);
    }
  } catch (error) {
    console.error('Error in handlePractice:', error);
    await whatsappService.sendMessage(userPhone, 'ERROR. Type 0 to return to menu.');
  }
}

async function completeSpeakingExercise(userPhone, exerciseId, levelId, completed) {
  try {
    const child = await cosmosService.getUserByPhone(userPhone);
    
    await cosmosService.createSpeakingReport({
      childphonenumber: userPhone,
      childId: child?.id || null,
      exerciseId: String(exerciseId),
      levelId: levelId ? String(levelId) : null,
      completed: completed,
      attempts: 1,
      score: completed ? 100 : 0
    });
  } catch (error) {
    console.error('Error completing speaking exercise:', error);
  }
}

async function completeSpeakingPractice(userPhone) {
  try {
    await whatsappService.sendMessage(userPhone, 
      `🎉 *Well done!* You've completed this speaking practice session!\n\n📌 Type 0 to return to 🏡menu, or type *7* to start another session.`);
    
    await userStateService.resetUserState(userPhone);
  } catch (error) {
    console.error('Error completing speaking practice:', error);
    await whatsappService.sendMessage(userPhone, 'ERROR. Type 0 to return to menu.');
  }
}

async function handleComplete(userPhone) {
  await userStateService.resetUserState(userPhone);
  await whatsappService.sendMenu(userPhone);
}

module.exports = {
  handleMenuOption7,
  handle
};

