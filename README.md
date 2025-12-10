# LenoKids Unified Application

Unified Node.js application combining web app, API server, and WhatsApp bot.

## Structure

```
lenokids-unified/
├── server.js                 # Main entry point
├── package.json              # Root dependencies
├── web.config                # Azure Web App configuration
├── src/
│   ├── server/              # Express API server
│   │   ├── config/          # Cosmos DB, Azure, WhatsApp configs
│   │   ├── controllers/     # API controllers
│   │   ├── routes/          # API routes
│   │   ├── services/        # Business logic services
│   │   └── middleware/      # Express middleware
│   ├── client/              # React frontend
│   │   └── src/            # React source code
│   └── whatsapp/           # WhatsApp Cloud API integration
│       ├── handlers/       # Webhook and message handlers
│       ├── flows/          # Conversation flows
│       └── services/       # WhatsApp API service
└── build/                   # React build output (generated)
```

## Setup

### 1. Install Dependencies

```bash
npm install
cd src/client && npm install && cd ../..
```

### 2. Environment Variables

Create a `.env` file in the root directory:

```env
# Server
PORT=3000
NODE_ENV=production

# Cosmos DB
COSMOS_DB_ENDPOINT=https://your-account.documents.azure.com:443/
COSMOS_DB_KEY=your_cosmos_db_key
COSMOS_DB_DATABASE_ID=lenokids

# WhatsApp Cloud API
WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id
WHATSAPP_ACCESS_TOKEN=your_access_token
WHATSAPP_VERIFY_TOKEN=your_verify_token
WHATSAPP_APP_SECRET=your_app_secret

# Azure Storage
AZURE_STORAGE_CONNECTION_STRING=your_connection_string
AZURE_STORAGE_CONTAINER_NAME=lenokids-media
AZURE_STORAGE_ACCOUNT_NAME=your_storage_account_name
```

### 3. Build Client

```bash
npm run client:build
```

### 4. Start Server

```bash
npm start
```

For development:

```bash
npm run dev
```

## Features

- **Unified Server**: Single Node.js process serving API, React app, and WhatsApp webhook
- **Cosmos DB**: NoSQL database for scalable data storage
- **WhatsApp Cloud API**: Official Meta WhatsApp API integration
- **Azure Web App Ready**: Configured for Azure deployment

## API Endpoints

- `/api/health` - Health check
- `/api/levels` - Level management
- `/api/sessions` - Session management
- `/api/questions` - Question management
- `/api/progress` - Progress tracking
- `/api/registration` - User registration
- `/api/login` - User authentication
- And more...

## WhatsApp Webhook

- `/webhook/whatsapp` - WhatsApp Cloud API webhook endpoint

## Deployment

### Azure Web App

1. Create Azure Web App
2. Configure environment variables in Azure Portal
3. Deploy code (GitHub Actions, Azure DevOps, or direct deployment)
4. Set startup command: `node server.js`

The `web.config` file is already configured for Azure IIS.

## Development

- `npm start` - Start production server
- `npm run dev` - Start development (server + client)
- `npm run server:dev` - Start server only (with nodemon)
- `npm run client:dev` - Start React dev server only
- `npm run client:build` - Build React app

