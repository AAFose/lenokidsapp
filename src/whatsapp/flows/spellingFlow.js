// Spelling Flow - WhatsApp bot integration
const userStateService = require('../../server/services/userStateService');
const cosmosService = require('../../server/services/cosmosService');
const whatsappService = require('../services/whatsappService');
const axios = require('axios');

// Use environment variable or default
const BASE_URL = process.env.API_URL || 'http://localhost:3001/api';

async function handleMenuOption5(userPhone) {
  try {
    const child = await cosmosService.getUserByPhone(userPhone);
    if (!child || !child.grade) {
      await whatsappService.sendMessage(userPhone, 
        '🤖 Please complete your registration first. Type *menu* to start.');
      return;
    }

    const uncompletedWords = await cosmosService.getUncompletedSpellingWords(userPhone, child.grade);
    
    if (!uncompletedWords || uncompletedWords.length === 0) {
      await whatsappService.sendMessage(userPhone, 
        '🅢🅟🅔🅛🅛🅘🅝🅖\n\n🙇‍♀️ Sorry kiddo, I am currently creating spelling words, \nI apologize for any inconvenience, I will inform you when I am done. \n\n📌 Type 0 to return to 🏡menu');
      return;
    }

    await userStateService.updateStepAndSubstep(userPhone, 'spelling', 'yes');
    await whatsappService.sendMessage(userPhone, 
      `🅢🅟🅔🅛🅛🅘🅝🅖\n\n✨ Ready to practice spelling? I'll give you ${uncompletedWords.length} words to spell!\n\n📌 Reply with *YES* when you are ready! 😊`);
  } catch (error) {
    console.error('Error in handleMenuOption5:', error);
    await whatsappService.sendMessage(userPhone, 
      '🤖 I am working on fixing this issue, The service will be back soon! I apologize for any inconvenience 🙇‍♀️💌');
  }
}

async function handle(userPhone, userMessage, substep, tracker) {
  if (substep === 'yes') {
    await handleYes(userPhone, userMessage);
  } else if (substep === 'word') {
    await handleWord(userPhone, userMessage, tracker);
  } else if (substep === 'complete') {
    await handleComplete(userPhone);
  }
}

async function handleYes(userPhone, userMessage) {
  try {
    if (userMessage.toLowerCase() !== 'yes') {
      await whatsappService.sendMessage(userPhone, 
        '🤖 Ready when you are 😁. 📌 Reply with *YES* when you are ready to start spelling practice!');
      return;
    }

    const child = await cosmosService.getUserByPhone(userPhone);
    const uncompletedWords = await cosmosService.getUncompletedSpellingWords(userPhone, child.grade);
    
    if (!uncompletedWords || uncompletedWords.length === 0) {
      await whatsappService.sendMessage(userPhone, 
        '🤖 Sorry kiddo, I do not have spelling words available at the moment.');
      await userStateService.resetUserState(userPhone);
      await whatsappService.sendMenu(userPhone);
      return;
    }

    // Store word list in tracker (JSON stringified)
    const wordsJson = JSON.stringify(uncompletedWords.map(w => w.id));
    await userStateService.updateAll(userPhone, 'spelling', 'word', wordsJson);
    
    // Send first word
    await sendNextWord(userPhone, uncompletedWords, 0);
  } catch (error) {
    console.error('Error in handleYes:', error);
    await whatsappService.sendMessage(userPhone, 'ERROR');
  }
}

async function handleWord(userPhone, userMessage, tracker) {
  try {
    // Parse tracker format: "wordIds|currentIndex"
    const parts = tracker.split('|');
    if (parts.length < 2) {
      await whatsappService.sendMessage(userPhone, 'Error: Invalid session. Type 0 to return to menu.');
      return;
    }
    
    const wordIdsArray = JSON.parse(parts[0]);
    const currentIndex = parseInt(parts[1] || '0');
    
    if (currentIndex >= wordIdsArray.length) {
      await completeSpellingPractice(userPhone);
      return;
    }

    // Get current word
    const wordId = wordIdsArray[currentIndex];
    const word = await cosmosService.getItem('spellingWords', wordId, 'default');
    
    if (!word) {
      await whatsappService.sendMessage(userPhone, 'Error: Word not found. Type 0 to return to menu.');
      return;
    }

    const userAnswer = userMessage.toLowerCase().trim();
    const correctAnswer = word.word.toLowerCase().trim();
    
    // Check answer
    if (userAnswer === correctAnswer) {
      await whatsappService.sendMessage(userPhone, 
        `✅ *Correct!* Great job! 🎉\n\n*${word.word}*\n📖 Definition: ${word.definition || 'N/A'}\n💡 Example: ${word.example || 'N/A'}`);
      
      // Record correct answer
      await cosmosService.createSpellingReport({
        childphonenumber: userPhone,
        wordId: word.id,
        word: word.word,
        correct: true,
        attempts: 1
      });
    } else {
      await whatsappService.sendMessage(userPhone, 
        `❌ Not quite right. The correct spelling is: *${word.word}*\n\n📖 Definition: ${word.definition || 'N/A'}\n💡 Example: ${word.example || 'N/A'}`);
      
      // Record incorrect answer
      await cosmosService.createSpellingReport({
        childphonenumber: userPhone,
        wordId: word.id,
        word: word.word,
        correct: false,
        attempts: 1,
        userAnswer: userAnswer
      });
    }

    // Wait a bit, then send next word
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // Get all words for next iteration
    const allWords = [];
    for (const id of wordIdsArray) {
      const w = await cosmosService.getItem('spellingWords', id, 'default');
      if (w) allWords.push(w);
    }

    const nextIndex = currentIndex + 1;
    if (nextIndex < allWords.length) {
      await userStateService.updateTracker(userPhone, `${JSON.stringify(wordIdsArray)}|${nextIndex}`);
      await sendNextWord(userPhone, allWords, nextIndex);
    } else {
      await completeSpellingPractice(userPhone);
    }
  } catch (error) {
    console.error('Error in handleWord:', error);
    await whatsappService.sendMessage(userPhone, 'ERROR processing your answer. Type 0 to return to menu.');
  }
}

async function sendNextWord(userPhone, words, index) {
  try {
    if (index >= words.length) {
      await completeSpellingPractice(userPhone);
      return;
    }

    const word = words[index];
    const wordIds = words.map(w => w.id);
    
    // Update tracker with current index
    await userStateService.updateTracker(userPhone, `${JSON.stringify(wordIds)}|${index}`);
    
    let message = `📝 *Word ${index + 1} of ${words.length}*\n\n`;
    message += `Can you spell this word?\n\n`;
    
    // Give context clues instead of showing the word
    if (word.definition) {
      message += `📖 *Definition:* ${word.definition}\n`;
    }
    if (word.example) {
      // Remove the word from example to make it a fill-in exercise
      const exampleWithBlank = word.example.replace(new RegExp(word.word, 'gi'), '_____');
      message += `💡 *Example:* ${exampleWithBlank}\n`;
    }
    if (word.syllables && Array.isArray(word.syllables) && word.syllables.length > 0) {
      message += `\n💡 *Hint:* This word has ${word.syllables.length} syllable${word.syllables.length > 1 ? 's' : ''}: ${word.syllables.join(' • ')}\n`;
    }
    
    message += `\n✏️ Type the spelling of this word:`;
    
    await whatsappService.sendMessage(userPhone, message);
  } catch (error) {
    console.error('Error sending next word:', error);
    await whatsappService.sendMessage(userPhone, 'ERROR. Type 0 to return to menu.');
  }
}

async function completeSpellingPractice(userPhone) {
  try {
    await userStateService.resetUserState(userPhone);
    await whatsappService.sendMessage(userPhone, 
      '🎉 *Spelling Practice Complete!*\n\nGreat job practicing your spelling! Keep up the excellent work! 💪✨\n\n📌 Type *0* or *menu* to return to the main menu.');
    await whatsappService.sendMenu(userPhone);
  } catch (error) {
    console.error('Error completing spelling practice:', error);
  }
}

async function handleComplete(userPhone) {
  await userStateService.resetUserState(userPhone);
  await whatsappService.sendMenu(userPhone);
}

module.exports = {
  handleMenuOption5,
  handle
};

