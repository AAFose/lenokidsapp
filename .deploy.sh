#!/bin/bash
# Azure Deployment Script
# This script installs all dependencies and builds the app for Azure deployment

echo "🚀 Installing dependencies..."

# Install root dependencies
echo "📦 Installing root dependencies..."
npm install

# Install client dependencies
echo "📦 Installing client dependencies..."
cd src/client
npm install
cd ../..

# Build React app
echo "🏗️ Building React app..."
cd src/client
npm run build
cd ../..

echo "✅ Build complete! Ready for deployment."
echo ""
echo "📝 Next steps:"
echo "1. Deploy to Azure (Azure will skip npm install since it's already done)"
echo "2. OR delete node_modules and let Azure install automatically:"
echo "   - rm -rf node_modules"
echo "   - rm -rf src/client/node_modules"
echo "   - Then deploy (Azure will install automatically)"

