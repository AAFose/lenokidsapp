# Azure Deployment Script (PowerShell)
# This script installs all dependencies and builds the app for Azure deployment

Write-Host "🚀 Installing dependencies..." -ForegroundColor Green

# Install root dependencies
Write-Host "📦 Installing root dependencies..." -ForegroundColor Yellow
npm install

# Install client dependencies
Write-Host "📦 Installing client dependencies..." -ForegroundColor Yellow
cd src/client
npm install
cd ../..

# Build React app
Write-Host "🏗️ Building React app..." -ForegroundColor Yellow
cd src/client
npm run build
cd ../..

Write-Host "✅ Build complete! Ready for deployment." -ForegroundColor Green
Write-Host ""
Write-Host "📝 Next steps:" -ForegroundColor Yellow
Write-Host "1. Deploy to Azure (Azure will skip npm install since it's already done)"
Write-Host "2. OR delete node_modules and let Azure install automatically:"
Write-Host "   - Remove-Item -Recurse -Force node_modules"
Write-Host "   - Remove-Item -Recurse -Force src/client/node_modules"
Write-Host "   - Then deploy (Azure will install automatically)"

