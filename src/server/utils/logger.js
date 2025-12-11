// Logger utility for application-wide logging
const fs = require('fs');
const path = require('path');

// Ensure logs directory exists
const logsDir = path.join(__dirname, '../../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Log file path
const logFile = path.join(logsDir, `app-${new Date().toISOString().split('T')[0]}.log`);
const errorLogFile = path.join(logsDir, `error-${new Date().toISOString().split('T')[0]}.log`);

// Helper function to format log messages
const formatMessage = (level, message, data = null) => {
  const timestamp = new Date().toISOString();
  const dataString = data ? ` | Data: ${JSON.stringify(data)}` : '';
  return `[${timestamp}] [${level}] ${message}${dataString}\n`;
};

// Logger object
const logger = {
  // Write to log file
  writeLog: (level, message, data = null) => {
    const logMessage = formatMessage(level, message, data);
    
    // Write to main log file
    fs.appendFile(logFile, logMessage, (err) => {
      if (err) {
        console.error('Failed to write to log file:', err);
      }
    });

    // Write errors to separate error log file
    if (level === 'ERROR' || level === 'FATAL') {
      fs.appendFile(errorLogFile, logMessage, (err) => {
        if (err) {
          console.error('Failed to write to error log file:', err);
        }
      });
    }
  },

  // Log levels
  info: (message, data = null) => {
    const logMessage = formatMessage('INFO', message, data);
    console.log(logMessage.trim());
    fs.appendFile(logFile, logMessage, (err) => {
      if (err) console.error('Failed to write to log file:', err);
    });
  },

  error: (message, error = null) => {
    const errorData = error ? {
      message: error.message,
      stack: error.stack,
      ...(error.code && { code: error.code })
    } : null;
    const logMessage = formatMessage('ERROR', message, errorData);
    console.error(logMessage.trim());
    
    // Write to both main log and error log
    fs.appendFile(logFile, logMessage, (err) => {
      if (err) console.error('Failed to write to log file:', err);
    });
    fs.appendFile(errorLogFile, logMessage, (err) => {
      if (err) console.error('Failed to write to error log file:', err);
    });
  },

  warn: (message, data = null) => {
    const logMessage = formatMessage('WARN', message, data);
    console.warn(logMessage.trim());
    fs.appendFile(logFile, logMessage, (err) => {
      if (err) console.error('Failed to write to log file:', err);
    });
  },

  debug: (message, data = null) => {
    if (process.env.NODE_ENV === 'development') {
      const logMessage = formatMessage('DEBUG', message, data);
      console.log(logMessage.trim());
      fs.appendFile(logFile, logMessage, (err) => {
        if (err) console.error('Failed to write to log file:', err);
      });
    }
  },

  // HTTP request logging (for morgan integration)
  http: (message) => {
    const logMessage = formatMessage('HTTP', message);
    fs.appendFile(logFile, logMessage, (err) => {
      if (err) console.error('Failed to write to log file:', err);
    });
  }
};

module.exports = logger;

