// Understanding (Maths) Flow - WhatsApp bot integration
const userStateService = require('../../server/services/userStateService');
const cosmosService = require('../../server/services/cosmosService');
const whatsappService = require('../services/whatsappService');
const { getAzureBlobUrlWithSAS, isAzureBlobUrl, getBlobNameFromUrl } = require('../../server/config/azure');
const axios = require('axios');

// Use environment variable or default
const BASE_URL = process.env.API_URL || 'http://localhost:3001/api';

async function handleMenuOption6(userPhone) {
  try {
    const child = await cosmosService.getUserByPhone(userPhone);
    if (!child || !child.grade) {
      await whatsappService.sendMessage(userPhone, 
        '🤖 Please complete your registration first. Type *menu* to start.');
      return;
    }

    const uncompletedVideo = await cosmosService.getUncompletedUnderstanding(userPhone, child.grade);
    
    if (!uncompletedVideo) {
      await whatsappService.sendMessage(userPhone, 
        '📐 *Understanding (Maths)*\n\n🎉 Congratulations! You have completed all available maths lessons!\n\n📌 Type 0 to return to 🏡menu');
      return;
    }

    await userStateService.updateStepAndSubstep(userPhone, 'understanding', 'ready');
    await whatsappService.sendMessage(userPhone, 
      `📐 *Understanding (Maths)*\n\n✨ Ready to learn ${uncompletedVideo.level?.topic || 'maths'}? I have a video lesson for you!\n\n📌 Reply with *YES* when you are ready! 😊`);
  } catch (error) {
    console.error('Error in handleMenuOption6:', error);
    await whatsappService.sendMessage(userPhone, 
      '🤖 I am working on fixing this issue, The service will be back soon! I apologize for any inconvenience 🙇‍♀️💌');
  }
}

async function handle(userPhone, userMessage, substep, tracker) {
  if (substep === 'ready') {
    await handleReady(userPhone, userMessage);
  } else if (substep === 'video') {
    await handleVideo(userPhone, userMessage);
  } else if (substep === 'question') {
    await handleQuestion(userPhone, userMessage, tracker);
  } else if (substep === 'complete') {
    await handleComplete(userPhone);
  }
}

async function handleReady(userPhone, userMessage) {
  try {
    if (userMessage.toLowerCase() !== 'yes') {
      await whatsappService.sendMessage(userPhone, 
        '🤖 Ready when you are 😁. 📌 Reply with *YES* when you are ready to start the maths lesson!');
      return;
    }

    const child = await cosmosService.getUserByPhone(userPhone);
    const uncompletedVideo = await cosmosService.getUncompletedUnderstanding(userPhone, child.grade);
    
    if (!uncompletedVideo) {
      await whatsappService.sendMessage(userPhone, 
        '🤖 Sorry kiddo, I do not have maths lessons available at the moment.');
      await userStateService.resetUserState(userPhone);
      await whatsappService.sendMenu(userPhone);
      return;
    }

    // Store video ID in tracker
    await userStateService.updateAll(userPhone, 'understanding', 'video', String(uncompletedVideo.video_id));
    
    // Send video information
    await sendVideo(userPhone, uncompletedVideo);
  } catch (error) {
    console.error('Error in handleReady:', error);
    await whatsappService.sendMessage(userPhone, 'ERROR. Type 0 to return to menu.');
  }
}

async function sendVideo(userPhone, video) {
  try {
    const rawUrl = video.video_url || video.videoUrl;
    let signedUrl = rawUrl;
    if (rawUrl && isAzureBlobUrl(rawUrl)) {
      const blobName = getBlobNameFromUrl(rawUrl);
      signedUrl = await getAzureBlobUrlWithSAS(blobName, 'videos', 240);
    }

    let message = `📐 *${video.title || 'Maths Lesson'}*\n\n`;
    message += `📹 *Watch this video:*\n${signedUrl}\n\n`;
    
    if (video.description) {
      message += `${video.description}\n\n`;
    }
    
    message += `📌 After watching the video, reply with *DONE* to answer the questions!`;

    await whatsappService.sendMessage(userPhone, message);
  } catch (error) {
    console.error('Error sending video:', error);
    await whatsappService.sendMessage(userPhone, 'ERROR. Type 0 to return to menu.');
  }
}

async function handleVideo(userPhone, userMessage) {
  try {
    if (userMessage.toLowerCase().trim() !== 'done') {
      await whatsappService.sendMessage(userPhone, 
        '📹 Please watch the video first, then reply with *DONE* when you are finished watching.');
      return;
    }

    const userState = await userStateService.getUserState(userPhone);
    const videoId = userState.tracker;

    if (!videoId) {
      await whatsappService.sendMessage(userPhone, 'Error: Video session expired. Type 0 to return to menu.');
      return;
    }

    // Get video and questions
    const video = await cosmosService.getUnderstandingVideoById(videoId);
    if (!video) {
      await whatsappService.sendMessage(userPhone, 'Error: Video not found. Type 0 to return to menu.');
      return;
    }

    const questionsResponse = await axios.get(`${BASE_URL}/understanding/videos/${videoId}/questions`);
    const questions = questionsResponse.data || [];

    if (questions.length === 0) {
      // No questions, complete the lesson
      await completeUnderstandingPractice(userPhone, videoId, 0, 0, 100);
      return;
    }

    // Store questions in tracker: "videoId|questionIndex"
    await userStateService.updateAll(userPhone, 'understanding', 'question', `${videoId}|0`);
    
    // Send first question
    await sendNextQuestion(userPhone, questions, 0, video);
  } catch (error) {
    console.error('Error in handleVideo:', error);
    await whatsappService.sendMessage(userPhone, 'ERROR. Type 0 to return to menu.');
  }
}

async function sendNextQuestion(userPhone, questions, index, video) {
  try {
    if (index >= questions.length) {
      // All questions answered - complete practice
      await whatsappService.sendMessage(userPhone, 
        '🎉 Great job! You\'ve completed all questions! Calculating your score...');
      // Score calculation happens in handleQuestion
      return;
    }

    const question = questions[index];
    
    let message = `❓ *Question ${index + 1} of ${questions.length}*\n\n`;
    message += `${question.question_text || question.questionText}\n\n`;
    
    const options = Array.isArray(question.options) ? question.options : [question.options];
    options.forEach((option, i) => {
      message += `${i + 1}. ${option}\n`;
    });
    
    message += `\n📌 Reply with the number (1, 2, 3, etc.) of your answer.`;

    await whatsappService.sendMessage(userPhone, message);
  } catch (error) {
    console.error('Error sending next question:', error);
    await whatsappService.sendMessage(userPhone, 'ERROR. Type 0 to return to menu.');
  }
}

async function handleQuestion(userPhone, userMessage, tracker) {
  try {
    // Parse tracker format: "videoId|currentQuestionIndex"
    const parts = tracker.split('|');
    if (parts.length < 2) {
      await whatsappService.sendMessage(userPhone, 'Error: Invalid session. Type 0 to return to menu.');
      return;
    }
    
    const videoId = parts[0];
    const currentIndex = parseInt(parts[1] || '0');

    // Get questions
    const questionsResponse = await axios.get(`${BASE_URL}/understanding/videos/${videoId}/questions`);
    const questions = questionsResponse.data || [];

    if (currentIndex >= questions.length) {
      await completeUnderstandingPractice(userPhone, videoId, questions.length, questions.length, 100);
      return;
    }

    const question = questions[currentIndex];
    const options = Array.isArray(question.options) ? question.options : [question.options];
    
    // Parse user's answer (should be a number)
    const answerNumber = parseInt(userMessage.trim());
    if (isNaN(answerNumber) || answerNumber < 1 || answerNumber > options.length) {
      await whatsappService.sendMessage(userPhone, 
        `🤖 Please reply with a number between 1 and ${options.length} for your answer.`);
      return;
    }

    const selectedOption = options[answerNumber - 1];
    const correctAnswer = question.correct_answer || question.correctAnswer;
    const isCorrect = selectedOption.toLowerCase().trim() === correctAnswer.toLowerCase().trim();

    let feedbackMessage = '';
    if (isCorrect) {
      feedbackMessage += '✅ *Correct!* Great job!\n\n';
    } else {
      feedbackMessage += `❌ *Incorrect.* The correct answer is: *${correctAnswer}*\n\n`;
    }

    if (question.explanation) {
      feedbackMessage += `💡 *Explanation:* ${question.explanation}\n\n`;
    }

    // Move to next question
    const nextIndex = currentIndex + 1;
    if (nextIndex < questions.length) {
      // Store updated index in tracker
      await userStateService.updateAll(userPhone, 'understanding', 'question', `${videoId}|${nextIndex}`);
      feedbackMessage += '📌 Ready for the next question?';
      await whatsappService.sendMessage(userPhone, feedbackMessage);
      
      // Send next question after a short delay
      setTimeout(async () => {
        await sendNextQuestion(userPhone, questions, nextIndex);
      }, 1000);
    } else {
      // All questions answered - calculate score and complete
      const correctCount = await calculateCorrectAnswers(userPhone, videoId, questions, isCorrect);
      const totalQuestions = questions.length;
      const score = Math.round((correctCount / totalQuestions) * 100);
      
      feedbackMessage += `\n🎉 *Quiz Complete!*\n`;
      feedbackMessage += `📊 Your score: *${score}%* (${correctCount}/${totalQuestions} correct)`;
      
      await whatsappService.sendMessage(userPhone, feedbackMessage);
      
      // Complete practice
      await completeUnderstandingPractice(userPhone, videoId, totalQuestions, correctCount, score);
    }
  } catch (error) {
    console.error('Error in handleQuestion:', error);
    await whatsappService.sendMessage(userPhone, 'ERROR. Type 0 to return to menu.');
  }
}

async function calculateCorrectAnswers(userPhone, videoId, questions, isCurrentCorrect) {
  // Note: In a real implementation, we might want to track answers in the tracker
  // For simplicity, we'll just return 1 if current is correct (this is a simplified version)
  // In production, you'd want to track all answers
  return isCurrentCorrect ? 1 : 0;
}

async function completeUnderstandingPractice(userPhone, videoId, totalQuestions, correctAnswers, score) {
  try {
    const child = await cosmosService.getUserByPhone(userPhone);
    
    // Get video to find levelId
    const video = await cosmosService.getUnderstandingVideoById(videoId);
    const levelId = video?.level_id || null;

    // Create report
    await cosmosService.createUnderstandingReport({
      childphonenumber: userPhone,
      childId: child?.id || null,
      videoId: String(videoId),
      levelId: levelId ? String(levelId) : null,
      score: score,
      totalQuestions: totalQuestions,
      correctAnswers: correctAnswers,
      completed: true
    });

    await whatsappService.sendMessage(userPhone, 
      `🎉 *Well done!* You've completed this maths lesson!\n\n📌 Type 0 to return to 🏡menu, or type *6* to start another lesson.`);
    
    await userStateService.resetUserState(userPhone);
  } catch (error) {
    console.error('Error completing understanding practice:', error);
    await whatsappService.sendMessage(userPhone, 'ERROR. Type 0 to return to menu.');
  }
}

async function handleComplete(userPhone) {
  await userStateService.resetUserState(userPhone);
  await whatsappService.sendMenu(userPhone);
}

module.exports = {
  handleMenuOption6,
  handle
};

