// Aggressive cache clearing script for development
const fs = require('fs');
const path = require('path');

const buildDir = path.join(__dirname, 'src', 'client', 'build');
const nodeModulesCache = path.join(__dirname, 'src', 'client', 'node_modules', '.cache');
const rootNodeModulesCache = path.join(__dirname, 'node_modules', '.cache');
const clientCache = path.join(__dirname, 'src', 'client', '.cache');

console.log('🧹 Clearing all caches aggressively...\n');

// Remove build directory
if (fs.existsSync(buildDir)) {
  fs.rmSync(buildDir, { recursive: true, force: true });
  console.log('✓ Cleared build directory');
}

// Remove client node_modules/.cache
if (fs.existsSync(nodeModulesCache)) {
  fs.rmSync(nodeModulesCache, { recursive: true, force: true });
  console.log('✓ Cleared src/client/node_modules/.cache');
}

// Remove root node_modules/.cache
if (fs.existsSync(rootNodeModulesCache)) {
  fs.rmSync(rootNodeModulesCache, { recursive: true, force: true });
  console.log('✓ Cleared root node_modules/.cache');
}

// Remove client .cache directory
if (fs.existsSync(clientCache)) {
  fs.rmSync(clientCache, { recursive: true, force: true });
  console.log('✓ Cleared src/client/.cache');
}

// Clear webpack cache if it exists
const webpackCache = path.join(__dirname, 'src', 'client', 'node_modules', '.cache', 'webpack');
if (fs.existsSync(webpackCache)) {
  fs.rmSync(webpackCache, { recursive: true, force: true });
  console.log('✓ Cleared webpack cache');
}

console.log('\n✨ All caches cleared! Restart your dev server now.');
console.log('💡 Tip: Use Ctrl+Shift+R in your browser for hard refresh.');

