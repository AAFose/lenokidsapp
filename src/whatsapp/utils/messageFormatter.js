// Message Formatter Utilities
class MessageFormatter {
  formatMainMenu() {
    return `*🏠 LenoKids Main Menu*\n\n` +
      `*1* - Classes & Games 📚🎮\n` +
      `*2* - Story Telling 📖\n` +
      `*3* - Handwriting ✍️\n` +
      `*4* - Dictionary 📖\n` +
      `*5* - Spelling Practice ✏️\n` +
      `*6* - Understanding (Maths) 📐\n` +
      `*7* - Speaking Practice 🎤\n\n` +
      `*0* - Back to Menu\n` +
      `*#u* - Update Profile\n` +
      `*#s* - Subscription Info`;
  }

  formatHelp() {
    return `*📖 LenoKids Help*\n\n` +
      `*Commands:*\n` +
      `• Type *menu* or *0* - Show main menu\n` +
      `• Type *1* - Start Classes & Games\n` +
      `• Type *2* - Start Story Telling\n` +
      `• Type *3* - Start Handwriting\n` +
      `• Type *4* - Use Dictionary\n` +
      `• Type *5* - Start Spelling Practice\n` +
      `• Type *6* - Start Understanding (Maths) Lesson\n` +
      `• Type *7* - Start Speaking Practice\n` +
      `• Type *#u* - Update your profile\n` +
      `• Type *#s* - View subscription info\n\n` +
      `*Dictionary Usage:*\n` +
      `Type: DF <word>\n` +
      `Example: DF home`;
  }

  formatWelcome() {
    return `👋 *Welcome to LenoKids!*\n\n` +
      `I'm your learning assistant! I'll help you learn through fun games and interactive quizzes.\n\n` +
      `Let's get started! 🚀`;
  }
}

module.exports = new MessageFormatter();

