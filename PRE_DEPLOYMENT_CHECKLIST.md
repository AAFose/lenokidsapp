# Pre-Deployment Checklist

## ✅ Code Cleanup (COMPLETED)
- [x] Single `node_modules` at root
- [x] Removed duplicate admin dashboard folders
- [x] All dependencies consolidated in root `package.json`
- [x] Client package.json has scripts only

## 🧪 Testing Checklist

### 1. Development Environment Test
```bash
# Test that development mode works
npm run dev
```
**Verify:**
- [ ] Server starts on port 3001
- [ ] React dev server starts on port 3000
- [ ] Browser opens automatically
- [ ] No console errors

### 2. Admin Dashboard Functionality
**Test at:** `http://localhost:3000/admin/settings`

- [ ] **Levels Tab:**
  - [ ] Create a new level
  - [ ] View existing levels
  - [ ] Level appears in list

- [ ] **Sessions Tab:**
  - [ ] Create a new session
  - [ ] Select level for session
  - [ ] Browse and select Azure video
  - [ ] Session created successfully
  - [ ] Session appears in list

- [ ] **Questions Tab:**
  - [ ] Select a session
  - [ ] Create a new question
  - [ ] Add 4 options
  - [ ] Select correct answer
  - [ ] Question created successfully
  - [ ] Question appears in list

### 3. Gaming Feature (Classes & Games)
**Test at:** `http://localhost:3000/lesson/classes`

- [ ] **Level Loading:**
  - [ ] Level loads correctly
  - [ ] Sessions display properly

- [ ] **Video Playback:**
  - [ ] YouTube videos play (if applicable)
  - [ ] Azure videos play correctly
  - [ ] Video completion detected
  - [ ] "Start Questions" button activates after video

- [ ] **Questions:**
  - [ ] Questions load after clicking "Start Questions"
  - [ ] Video and instructions disappear when questions show
  - [ ] Can select answers
  - [ ] Feedback shows correctly
  - [ ] Score calculated properly

- [ ] **Session Completion:**
  - [ ] Auto-advances to next session after completion
  - [ ] Shows completion message

- [ ] **Level Completion:**
  - [ ] Shows congratulation message when passing (85%+)
  - [ ] Shows "Keep Trying" message when failing (<85%)
  - [ ] "Play Reward Game" button works (opens Poki.com)
  - [ ] "Next Level" button works
  - [ ] "Retry Level" button works for failed levels

- [ ] **All Levels Completed:**
  - [ ] Shows special completion screen
  - [ ] Beautiful congratulation message
  - [ ] "Back to Dashboard" button works

### 4. Other Features
- [ ] **Navigation:**
  - [ ] All routes work
  - [ ] Back buttons work
  - [ ] Dashboard links work

- [ ] **User Authentication:**
  - [ ] Login works
  - [ ] Registration works
  - [ ] Dashboard access works

### 5. Production Build Test
```bash
# Build for production
npm run build

# Test production build locally
npm start
```
**Verify:**
- [ ] Build completes without errors
- [ ] Production server starts
- [ ] App loads at `http://localhost:3001` (or your PORT)
- [ ] All routes work
- [ ] Admin dashboard works
- [ ] Gaming feature works
- [ ] No console errors

## 🔧 Environment Variables

Create `.env` file in root with:

```env
# Server Configuration
PORT=3001
NODE_ENV=production

# Database (PostgreSQL)
DATABASE_URL=your_postgresql_connection_string
# OR individual fields:
DB_HOST=your_host
DB_PORT=5432
DB_NAME=your_database
DB_USER=your_username
DB_PASSWORD=your_password

# Azure Blob Storage
AZURE_STORAGE_ACCOUNT_NAME=lenokidsapp
AZURE_STORAGE_CONTAINER_NAME=videos
AZURE_STORAGE_CONNECTION_STRING=your_azure_connection_string

# WhatsApp (if using)
WHATSAPP_API_TOKEN=your_token
WHATSAPP_PHONE_NUMBER_ID=your_phone_id
```

## 📦 Deployment Preparation

### 1. Verify File Structure
```
Lenokids/
├── node_modules/          # ✅ Single node_modules
├── package.json           # ✅ All dependencies
├── package-lock.json      # ✅ Lock file
├── .env                   # ⚠️ Create this with your values
├── server.js              # ✅ Main server
├── src/
│   ├── client/
│   │   ├── package.json   # ✅ Scripts only
│   │   └── src/           # ✅ React source
│   └── server/            # ✅ Backend API
└── web.config             # ✅ (if deploying to Azure/IIS)
```

### 2. Build Commands
```bash
# Install dependencies (if not already done)
npm install

# Build React app for production
npm run build

# Test production build locally
npm start
```

### 3. Files to Deploy
**Include:**
- ✅ `node_modules/` (or run `npm install` on server)
- ✅ `package.json` and `package-lock.json`
- ✅ `server.js`
- ✅ `src/` (entire folder)
- ✅ `.env` (with production values)
- ✅ `web.config` (if Azure/IIS)
- ✅ `src/client/build/` (after running `npm run build`)

**Exclude:**
- ❌ `.git/` (if using git)
- ❌ `node_modules/` (if installing on server)
- ❌ Development files (`.env.development`, etc.)

## 🚀 Deployment Steps

1. **Test Everything Locally** (use checklist above)
2. **Set Environment Variables** on deployment platform
3. **Build Production Version:**
   ```bash
   npm run build
   ```
4. **Deploy Files** to your hosting platform
5. **Install Dependencies** on server (if needed):
   ```bash
   npm install --production
   ```
6. **Start Server:**
   ```bash
   npm start
   ```

## ⚠️ Common Issues to Check

- [ ] Database connection string is correct
- [ ] Azure Storage connection string is correct
- [ ] CORS settings allow your domain
- [ ] Port is available (check PORT environment variable)
- [ ] All API endpoints work
- [ ] Static files are served correctly
- [ ] React Router works (check server.js routing)

## 📝 Notes

- The app uses a single `node_modules` at root
- React app is built to `src/client/build/`
- Server serves the built React app in production
- In development, React dev server runs separately
- Admin dashboard is at `/admin/settings`
- Gaming feature is at `/lesson/classes`




