// Validation Service - Input validation methods
class ValidationService {
  // Validate name (letters, spaces, min length)
  isValidName(name) {
    if (!name || typeof name !== 'string') {
      return false;
    }
    
    const trimmed = name.trim();
    
    // Check minimum length
    if (trimmed.length < 2) {
      return false;
    }
    
    // Check for valid characters (letters, spaces, hyphens, apostrophes)
    const nameRegex = /^[a-zA-Z\s\-']+$/;
    if (!nameRegex.test(trimmed)) {
      return false;
    }
    
    // Check that it's not all spaces
    if (trimmed.replace(/\s/g, '').length === 0) {
      return false;
    }
    
    return true;
  }

  // Validate age (numeric, LenoKids range 5–13)
  isValidAge(age) {
    if (!age || typeof age !== 'string') {
      return false;
    }
    
    const ageNum = parseInt(age.trim(), 10);
    
    // Check if it's a valid number
    if (isNaN(ageNum)) {
      return false;
    }
    
    // Check strict age range (5–13 for LenoKids)
    if (ageNum < 5 || ageNum > 13) {
      return false;
    }
    
    return true;
  }

  // Validate email format
  isValidEmail(email) {
    if (!email || typeof email !== 'string') {
      return false;
    }
    
    const trimmed = email.trim().toLowerCase();
    
    // Basic email regex
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    
    if (!emailRegex.test(trimmed)) {
      return false;
    }
    
    // Check for common email providers or valid domain
    const validDomains = ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'icloud.com'];
    const domain = trimmed.split('@')[1];
    
    // Allow any valid domain format, not just common ones
    return domain && domain.length > 0;
  }

  // Validate phone number format
  isValidPhoneNumber(phone) {
    if (!phone || typeof phone !== 'string') {
      return false;
    }
    
    const trimmed = phone.trim();
    
    // Remove common formatting characters including + sign
    const cleaned = trimmed.replace(/[\s\-\(\)\+]/g, '');
    
    // Check if it's all digits
    if (!/^\d+$/.test(cleaned)) {
      return false;
    }
    
    // Check reasonable length (10-15 digits for international numbers)
    if (cleaned.length < 10 || cleaned.length > 15) {
      return false;
    }
    
    return true;
  }

  // Validate grade (numeric, reasonable range)
  isValidGrade(grade) {
    if (!grade || typeof grade !== 'string') {
      return false;
    }
    
    const gradeNum = parseInt(grade.trim(), 10);
    
    if (isNaN(gradeNum)) {
      return false;
    }
    
    // Check reasonable grade range (0-12)
    if (gradeNum < 0 || gradeNum > 12) {
      return false;
    }
    
    return true;
  }
}

module.exports = new ValidationService();

