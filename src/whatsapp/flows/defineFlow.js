// Dictionary/Define Flow - Based on reference Python implementation
const whatsappService = require('../services/whatsappService');
const { WordNet } = require('natural');

// Initialize WordNet (alternative to NLTK)
let wordnet = null;
try {
  wordnet = new WordNet();
} catch (error) {
  console.warn('WordNet not available, dictionary feature may be limited');
}

async function handleMenuOption4(userPhone) {
  try {
    await whatsappService.sendImage(userPhone, 
      'https://lenokidsimages.s3.amazonaws.com/define.jpg',
      '📌 *Instruction:* Use this commands: DF <Your word>\n\n*For example:* DF home');
    
    await new Promise(resolve => setTimeout(resolve, 2000));
    await whatsappService.sendMessage(userPhone, 'What would you like me to define?');
  } catch (error) {
    console.error('Error in handleMenuOption4:', error);
    await whatsappService.sendMessage(userPhone, 
      '🤖 I could not find a definition and do not know this word. Please ask you guardian to assist you.');
  }
}

async function handle(userPhone, userMessage) {
  if (userMessage.toLowerCase().startsWith('df ')) {
    await handleDefineCommand(userPhone, userMessage);
  } else {
    await handleMenuOption4(userPhone);
  }
}

async function handleDefineCommand(userPhone, userMessage) {
  try {
    const word = userMessage.toUpperCase().replace('DF', '').trim();
    
    if (!word) {
      await whatsappService.sendMessage(userPhone, 
        '🤖 Please provide a word to define. Example: DF home');
      return;
    }

    const definition = await getRecords(word);
    
    if (definition) {
      await whatsappService.sendMessage(userPhone, definition);
      await new Promise(resolve => setTimeout(resolve, 5000));
      await whatsappService.sendMessage(userPhone, '📌 Reply with 0 anytime you want to return to menu.');
    } else {
      await whatsappService.sendMessage(userPhone, 
        '🤖 I could not find a definition and do not know this word. Please ask you guardian to assist you.');
    }
  } catch (error) {
    console.error('Error in handleDefineCommand:', error);
    await whatsappService.sendMessage(userPhone, 
      '🤖 I could not find a definition and do not know this word. Please ask you guardian to assist you.');
  }
}

async function getRecords(word) {
  try {
    if (!wordnet) {
      // Fallback: return simple message if WordNet not available
      return `*Definition* 🗣 \n\n➡️ *${word}*\n\nDefinition: A word in the English language.\n\nNote: Full dictionary feature requires WordNet library setup.`;
    }

    const synsets = await new Promise((resolve, reject) => {
      wordnet.lookup(word.toLowerCase(), (results) => {
        if (results && results.length > 0) {
          resolve(results);
        } else {
          resolve([]);
        }
      });
    });

    if (!synsets || synsets.length === 0) {
      return null;
    }

    const dform = {
      'n': 'noun',
      'v': 'verb',
      'a': 'adjective',
      'r': 'adverb',
      's': 'adjective satellite'
    };

    let resp = '*Definition* 🗣 \n\n';
    const antonyms = [];

    for (const syn of synsets.slice(0, 2)) {
      const definition = syn.gloss || syn.definition || '';
      const form = syn.pos || '';
      const examples = syn.examples || [];

      resp += `➡️ *${word}*-${dform[form] || form}\n`;
      resp += `*Definition* : ${definition.charAt(0).toUpperCase() + definition.slice(1)}.\n\n`;

      // Collect antonyms
      if (syn.antonyms && syn.antonyms.length > 0) {
        antonyms.push(...syn.antonyms);
      }
    }

    if (antonyms.length > 0) {
      resp += 'Antonyms : \n';
      resp += [...new Set(antonyms)].join('\n');
    }

    return resp;
  } catch (error) {
    console.error('Error getting word definition:', error);
    return null;
  }
}

module.exports = {
  handleMenuOption4,
  handle,
  handleDefineCommand
};

