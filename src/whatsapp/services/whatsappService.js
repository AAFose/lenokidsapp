// WhatsApp Cloud API Service
const axios = require('axios');
const { WHATSAPP_API_URL, WHATSAPP_ACCESS_TOKEN } = require('../../server/config/whatsapp');

class WhatsAppService {
  // Send plain text message
  async sendMessage(phoneNumber, text) {
    try {
      if (!WHATSAPP_API_URL || !WHATSAPP_ACCESS_TOKEN) {
        console.error('WhatsApp API not configured');
        return null;
      }

      const response = await axios.post(
        `${WHATSAPP_API_URL}/messages`,
        {
          messaging_product: 'whatsapp',
          to: phoneNumber,
          type: 'text',
          text: { body: text }
        },
        {
          headers: {
            'Authorization': `Bearer ${WHATSAPP_ACCESS_TOKEN}`,
            'Content-Type': 'application/json'
          }
        }
      );

      return response.data;
    } catch (error) {
      console.error('Error sending WhatsApp message:', error.response?.data || error.message);
      throw error;
    }
  }

  // Send template message with variables
  async sendTemplateMessage(phoneNumber, templateName, variables) {
    try {
      if (!WHATSAPP_API_URL || !WHATSAPP_ACCESS_TOKEN) {
        console.error('WhatsApp API not configured');
        return null;
      }

      // Convert variables object to array format expected by WhatsApp API
      const components = [];
      if (variables && Object.keys(variables).length > 0) {
        const params = Object.keys(variables).sort().map(key => ({
          type: 'text',
          text: String(variables[key])
        }));
        
        components.push({
          type: 'body',
          parameters: params
        });
      }

      const payload = {
        messaging_product: 'whatsapp',
        to: phoneNumber,
        type: 'template',
        template: {
          name: templateName,
          language: { code: 'en' }
        }
      };

      if (components.length > 0) {
        payload.template.components = components;
      }

      const response = await axios.post(
        `${WHATSAPP_API_URL}/messages`,
        payload,
        {
          headers: {
            'Authorization': `Bearer ${WHATSAPP_ACCESS_TOKEN}`,
            'Content-Type': 'application/json'
          }
        }
      );

      return response.data;
    } catch (error) {
      console.error('Error sending WhatsApp template:', error.response?.data || error.message);
      throw error;
    }
  }

  // Send image
  async sendImage(phoneNumber, imageUrl, caption = '') {
    try {
      if (!WHATSAPP_API_URL || !WHATSAPP_ACCESS_TOKEN) {
        console.error('WhatsApp API not configured');
        return null;
      }

      const response = await axios.post(
        `${WHATSAPP_API_URL}/messages`,
        {
          messaging_product: 'whatsapp',
          to: phoneNumber,
          type: 'image',
          image: {
            link: imageUrl,
            caption: caption
          }
        },
        {
          headers: {
            'Authorization': `Bearer ${WHATSAPP_ACCESS_TOKEN}`,
            'Content-Type': 'application/json'
          }
        }
      );

      return response.data;
    } catch (error) {
      console.error('Error sending WhatsApp image:', error.response?.data || error.message);
      throw error;
    }
  }

  // Send main menu
  async sendMenu(phoneNumber) {
    const menuText = `*🏠 LenoKids Main Menu*\n\n` +
      `*1* - Classes & Games 📚🎮\n` +
      `*2* - Story Telling 📖\n` +
      `*3* - Handwriting ✍️\n` +
      `*4* - Dictionary 📖\n` +
      `*5* - Spelling Practice ✏️\n\n*6* - Understanding (Maths) 📐\n*7* - Speaking Practice 🎤\n\n` +
      `*0* - Back to Menu\n` +
      `*#u* - Update Profile\n` +
      `*#s* - Subscription Info`;
    
    return await this.sendMessage(phoneNumber, menuText);
  }
}

module.exports = new WhatsAppService();

