// WhatsApp Cloud API Webhook Handler
const express = require('express');
const crypto = require('crypto');
const { WHATSAPP_VERIFY_TOKEN, WHATSAPP_APP_SECRET } = require('../../server/config/whatsapp');
const messageHandler = require('./messageHandler');

const router = express.Router();

// Verify webhook (required by Meta)
router.get('/', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === WHATSAPP_VERIFY_TOKEN) {
    console.log('✅ Webhook verified');
    res.status(200).send(challenge);
  } else {
    res.sendStatus(403);
  }
});

// Verify webhook signature
function verifySignature(req, res, buf) {
  // Skip signature verification in development if secret is not set
  if (process.env.NODE_ENV === 'development' && !WHATSAPP_APP_SECRET) {
    return;
  }

  const signature = req.headers['x-hub-signature-256'];
  if (!signature) {
    if (process.env.NODE_ENV === 'development') {
      console.warn('⚠️  Missing signature in development mode - skipping verification');
      return;
    }
    throw new Error('Missing signature');
  }

  if (!WHATSAPP_APP_SECRET) {
    if (process.env.NODE_ENV === 'development') {
      console.warn('⚠️  WHATSAPP_APP_SECRET not set in development mode - skipping verification');
      return;
    }
    throw new Error('WHATSAPP_APP_SECRET not configured');
  }

  const hash = crypto
    .createHmac('sha256', WHATSAPP_APP_SECRET)
    .update(buf)
    .digest('hex');

  const expectedSignature = `sha256=${hash}`;
  
  if (signature !== expectedSignature) {
    if (process.env.NODE_ENV === 'development') {
      console.warn('⚠️  Invalid signature in development mode - skipping verification');
      return;
    }
    throw new Error('Invalid signature');
  }
}

// Handle incoming webhook events
router.post('/', express.json({ verify: verifySignature }), async (req, res) => {
  try {
    const body = req.body;

    // Respond to webhook immediately (Meta requires < 20 seconds)
    res.status(200).send('OK');

    // Process webhook data
    if (body.object === 'whatsapp_business_account') {
      body.entry?.forEach(async (entry) => {
        const changes = entry.changes;
        changes?.forEach(async (change) => {
          if (change.field === 'messages') {
            const value = change.value;
            
            // Handle status updates
            if (value.statuses) {
              console.log('📊 Message status update:', value.statuses);
              return;
            }

            // Handle incoming messages
            if (value.messages) {
              const message = value.messages[0];
              const from = message.from;
              const messageBody = message.text?.body || '';
              const messageId = message.id;

              console.log(`📨 Incoming message from ${from}: ${messageBody}`);

              // Process message
              await handleIncomingMessage(from, messageBody, messageId);
            }
          }
        });
      });
    }
  } catch (error) {
    console.error('❌ Webhook error:', error);
  }
});

// Handle incoming message
async function handleIncomingMessage(from, messageBody, messageId) {
  try {
    // Create a mock request object similar to reference code
    const mockRequest = {
      body: {
        From: from,
        Message: messageBody
      },
      POST: {
        From: from,
        Body: messageBody
      }
    };

    // Get user state (equivalent to query_results in reference)
    const userStateService = require('../../server/services/userStateService');
    const userState = await userStateService.getUserState(from);

    // Process message using message handler
    await messageHandler.generate_response(mockRequest, [userState]);
  } catch (error) {
    console.error('❌ Error handling message:', error);
    const whatsappService = require('../services/whatsappService');
    await whatsappService.sendMessage(from, '❌ Sorry, I encountered an error. Please try again.');
  }
}

// Initialize WhatsApp Cloud API
async function initializeWhatsApp() {
  try {
    const { WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_ACCESS_TOKEN } = require('../../server/config/whatsapp');
    if (!WHATSAPP_PHONE_NUMBER_ID || !WHATSAPP_ACCESS_TOKEN) {
      console.warn('⚠️  WhatsApp Cloud API not configured. Set WHATSAPP_PHONE_NUMBER_ID and WHATSAPP_ACCESS_TOKEN');
      return;
    }

    console.log('✅ WhatsApp Cloud API configured');
  } catch (error) {
    console.error('❌ Error initializing WhatsApp:', error);
  }
}

module.exports = {
  router,
  initializeWhatsApp
};

