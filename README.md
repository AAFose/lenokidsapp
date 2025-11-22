# Lenokids

📖 Overview
Lenokids is an innovative educational platform that helps children aged 5-13 improve their reading, writing, spelling, and comprehension skills through interactive lessons and games. Our unique approach combines the accessibility of WhatsApp with a rich web application, providing personalized learning experiences that adapt to each child's progress.

🎯 Why Lenokids?
Dual Access: Learn via WhatsApp on parent's phone or through our web app

Adaptive Learning: AI-powered system adjusts difficulty based on performance

Child-Safe: COPPA-compliant with strict privacy protections

Engaging Content: Games, stories, and interactive lessons that kids love

Progress Tracking: Real-time monitoring for parents and educators

🚀 Quick Start
For Parents & Users
Option 1: WhatsApp (Recommended)

Save +1-555-LENO-KIDS to your contacts

Send "HELLO" to start learning

Follow the onboarding instructions

Option 2: Web App

Visit app.lenokids.com

Create a parent account

Add your child's profile

Start learning!

For Developers
bash
# Clone and setup in 5 minutes
git clone https://github.com/lenokids/lenokids.git
cd lenokids
./scripts/setup.sh

# Start all services
docker-compose up -d

# Access applications:
# - Web App: http://localhost:3000
# - API: http://localhost:3001
# - Admin: http://localhost:3002
✨ Features
For Children
Feature	Description	Platform
Interactive Lessons	Adaptive learning in reading, writing, spelling	📱 💻
Storytelling	Audio stories with comprehension questions	📱 💻
Educational Games	Fun games that teach core skills	📱 💻
Progress Tracking	Stars, badges, and achievement system	📱 💻
Handwriting Practice	AI-powered handwriting analysis	📱 💻
For Parents
Feature	Description	Platform
Progress Dashboard	Real-time learning analytics	💻
Activity Reports	Weekly progress summaries	💻 📧
Subscription Management	Plan upgrades and billing	💻
Multiple Children	Manage multiple child profiles	💻
For Educators
Feature	Description	Platform
Classroom View	Monitor multiple students	💻
Performance Analytics	Skill-level insights	💻
Content Management	Custom lesson planning	💻
🛠 Tech Stack
Backend Services
Runtime: Node.js 18+ with Express.js

Database: PostgreSQL with Sequelize ORM

Cache: Redis for sessions and real-time features

Authentication: JWT with refresh tokens

File Storage: AWS S3 / Cloudflare R2

Frontend Applications
Web App: React 18 with Context API

Admin Dashboard: React with Chart.js

Styling: CSS3 with responsive design

State Management: React Hooks & Context

AI/ML Services
Handwriting Analysis: Google Vision API

Adaptive Learning: Custom algorithm with OpenAI integration

NLP: Dialogflow for WhatsApp conversations

Infrastructure
Containerization: Docker & Docker Compose

CI/CD: GitHub Actions

Monitoring: Sentry, Prometheus

Deployment: AWS ECS / Azure Container Instances

📁 Project Structure
text
lenokids/
├── 📁 backend/                 # Main API server (Node.js/Express)
├── 📁 web-app/                # React web application
├── 📁 whatsapp-bot/           # WhatsApp bot service
├── 📁 admin-dashboard/        # Parent/educator dashboard
├── 📁 shared/                 # Shared utilities and types
├── 📁 docs/                   # Project documentation
└── 📁 scripts/                # Development and deployment scripts
🚀 Development
Prerequisites
Node.js 18.x or higher

PostgreSQL 14.x or higher

Redis 6.x or higher

Git

Environment Setup
Clone Repository

bash
git clone https://github.com/lenokids/lenokids.git
cd lenokids
Install Dependencies

bash
npm run install:all
Database Setup

bash
# Using Docker (recommended)
docker-compose up -d postgres redis

# Or manually
createdb lenokids_dev
npm run db:migrate
npm run db:seed
Environment Configuration

bash
cp backend/.env.example backend/.env
cp web-app/.env.example web-app/.env
# Edit .env files with your configuration
Start Development Servers

bash
# Start all services
npm run dev:all

# Or start individually:
# Terminal 1: npm run dev:backend
# Terminal 2: npm run dev:frontend
# Terminal 3: npm run dev:whatsapp
Access Points
Web Application: http://localhost:3000

API Server: http://localhost:3001

Admin Dashboard: http://localhost:3002

API Documentation: http://localhost:3001/api/docs

🧪 Testing
bash
# Run all tests
npm test

# Run specific test suites
npm run test:backend
npm run test:frontend
npm run test:e2e

# Test with coverage
npm run test:coverage

# Linting
npm run lint
npm run lint:fix
🚢 Deployment
Production Deployment
bash
# Build all applications
npm run build:all

# Deploy using Docker
docker-compose -f docker-compose.prod.yml up -d

# Or using CI/CD (automated on main branch merge)
# GitHub Actions handles deployment automatically
Environment Variables
Key environment variables needed for production:

env
# Database
DATABASE_URL=postgresql://user:pass@host:5432/lenokids
REDIS_URL=redis://host:6379

# Security
JWT_SECRET=your-super-secure-jwt-secret
JWT_REFRESH_SECRET=your-refresh-secret

# WhatsApp
WHATSAPP_BUSINESS_ID=your-business-id
WHATSAPP_ACCESS_TOKEN=your-access-token

# External APIs
OPENAI_API_KEY=your-openai-key
GOOGLE_VISION_API_KEY=your-vision-key
🤝 Contributing
We love contributions! Here's how you can help:

Ways to Contribute
🐛 Report bugs

💡 Suggest new features

📝 Improve documentation

🔧 Fix issues and submit PRs

🎨 Enhance UI/UX design

Development Process
Fork the repository

Create a feature branch

bash
git checkout -b feature/amazing-feature
Make your changes

Add tests and ensure they pass

Commit your changes

bash
git commit -m 'feat: add amazing feature'
Push to your branch

bash
git push origin feature/amazing-feature
Open a Pull Request

Code Standards
Follow existing code style

Write meaningful commit messages

Add tests for new features

Update documentation

Ensure all tests pass

📊 API Documentation
Core Endpoints
Endpoint	Method	Description	Authentication
/api/auth/login	POST	User login	Public
/api/auth/register	POST	User registration	Public
/api/lessons	GET	List available lessons	Bearer Token
/api/lessons/:id/start	POST	Start a lesson	Bearer Token
/api/progress	GET	User progress data	Bearer Token
/api/children	GET	List child profiles	Bearer Token
Example API Usage
javascript
// Start a lesson
const response = await fetch('/api/lessons/123/start', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer your-token',
    'Content-Type': 'application/json'
  }
});

// Get progress
const progress = await fetch('/api/progress', {
  headers: {
    'Authorization': 'Bearer your-token'
  }
});
🏛️ Architecture
System Design
text
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   WhatsApp      │    │   Unified        │    │   Web App       │
│   Chatbot       │◄──►│   Backend API    │◄──►│   (React)       │
│   (Node.js)     │    │   (Node.js)      │    │                 │
└─────────────────┘    └──────────────────┘    └─────────────────┘
         │                        │                        │
         │                        │                        │
┌────────▼────────┐       ┌───────▼───────┐        ┌───────▼───────┐
│  WhatsApp       │       │   PostgreSQL  │        │   Admin       │
│  Business API   │       │   Database    │        │   Dashboard   │
└─────────────────┘       └───────────────┘        └───────────────┘
                                 │
                          ┌──────▼──────┐
                          │    Redis    │
                          │   Cache     │
                          └─────────────┘
Data Flow
User Interaction via WhatsApp or Web App

Request Processing by unified backend

Adaptive Logic determines appropriate content

Progress Tracking updates user profile

Response Delivery through appropriate channel

📈 Performance
Current Metrics
API Response Time: < 200ms average

Concurrent Users: 1,000+ supported

Uptime: 99.9% SLA

Data Processing: Real-time adaptive learning

Monitoring
Application performance with New Relic

Error tracking with Sentry

User analytics with Google Analytics

Database performance with PGHero

🔒 Security
Data Protection
Encryption: AES-256 for data at rest

TLS/SSL: All data in transit encrypted

Authentication: JWT with secure refresh tokens

Authorization: Role-based access control

Privacy Compliance
COPPA: Full compliance for children's data

GDPR: European data protection standards

Data Minimization: Collect only essential data

Parental Consent: Required for all child accounts

📞 Support
Getting Help
Documentation: docs.lenokids.com

Community Forum: community.lenokids.com

Email Support: support@lenokids.com

Bug Reports: GitHub Issues

Resources
User Guide

API Documentation

Deployment Guide

Troubleshooting

🏢 Team
Lenokids is developed by a passionate team of educators, developers, and designers committed to making quality education accessible to every child.

Core Team
Sarah Chen - Lead Developer & Education Specialist

Marcus Rodriguez - Full Stack Developer

Dr. Emily Watson - Child Psychology & Curriculum Design

James Kim - DevOps & Infrastructure

📄 License
This project is licensed under the MIT License - see the LICENSE file for details.

🙏 Acknowledgments
Icons by Feather Icons

Educational content partners

Our amazing community of testers and contributors

Open source projects that make this possible

<div align="center">
Made with ❤️ for the future generation of learners

Website • Blog • Careers • Privacy

</div>
