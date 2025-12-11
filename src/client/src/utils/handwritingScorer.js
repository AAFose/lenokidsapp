// handwritingScorer.js - Lightweight client-side handwriting scoring utility
// Uses pattern matching and shape analysis for basic handwriting validation

/**
 * Analyze handwriting from canvas or image
 * @param {HTMLCanvasElement|string} imageSource - Canvas element or base64 image data
 * @param {string} expectedText - The text that should be written
 * @returns {Promise<Object>} Scoring result with score, feedback, and flags
 */
export async function analyzeHandwriting(imageSource, expectedText) {
  try {
    // Normalize expected text (trim, lowercase for comparison)
    const normalizedExpected = expectedText.trim().toLowerCase();
    const expectedLength = normalizedExpected.length;

    // Convert image source to canvas for analysis
    const canvas = await imageToCanvas(imageSource);
    const ctx = canvas.getContext('2d');

    // Get image data for analysis
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const pixels = imageData.data;

    // Calculate scoring components
    const lengthScore = calculateLengthScore(canvas, expectedLength);
    const characterScore = calculateCharacterScore(canvas, normalizedExpected);
    const shapeScore = calculateShapeQuality(canvas);
    const clarityScore = calculateClarityScore(canvas, pixels);

    // Weighted final score
    const finalScore = Math.round(
      lengthScore * 0.20 +
      characterScore * 0.40 +
      shapeScore * 0.25 +
      clarityScore * 0.15
    );

    // Ensure score is between 0-100
    const score = Math.max(0, Math.min(100, finalScore));

    // Calculate flags
    const unlockGame = score >= 85;
    const canProgress = score >= 50;

    // Generate feedback
    const feedback = generateFeedback(score, lengthScore, characterScore, shapeScore, clarityScore, expectedText);

    return {
      score,
      accuracyRating: getAccuracyRating(score),
      strengths: feedback.strengths,
      improvements: feedback.improvements,
      unlockGame,
      canProgress,
      expectedText
    };
  } catch (error) {
    console.error('Error analyzing handwriting:', error);
    // Return default low score on error
    return {
      score: 30,
      accuracyRating: 'needs_improvement',
      strengths: ['Keep practicing!'],
      improvements: ['Try to write more clearly', 'Focus on letter formation'],
      unlockGame: false,
      canProgress: false,
      expectedText
    };
  }
}

/**
 * Convert image source (canvas or base64) to canvas element
 */
async function imageToCanvas(imageSource) {
  if (imageSource instanceof HTMLCanvasElement) {
    return imageSource;
  }

  // If it's a base64 string or data URL
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
      resolve(canvas);
    };
    img.onerror = reject;
    img.src = imageSource;
  });
}

/**
 * Calculate score based on text length (20% weight)
 * Compares expected length with detected writing area
 */
function calculateLengthScore(canvas, expectedLength) {
  // Analyze canvas to estimate character count
  // Simple heuristic: count distinct writing regions
  const ctx = canvas.getContext('2d');
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const pixels = imageData.data;

  // Count non-white pixels (writing)
  let writingPixels = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];
    // Check if pixel is not white (threshold for writing)
    if (r < 240 || g < 240 || b < 240) {
      writingPixels++;
    }
  }

  // Estimate character count based on writing density
  // Rough estimate: more pixels = more characters
  const estimatedLength = Math.max(1, Math.round(writingPixels / 1000));
  const lengthDiff = Math.abs(estimatedLength - expectedLength);
  
  // Score decreases as difference increases
  const maxDiff = Math.max(expectedLength, 5);
  const score = Math.max(0, 100 - (lengthDiff / maxDiff) * 100);
  
  return score;
}

/**
 * Calculate score based on character recognition (40% weight)
 * Uses pattern matching for basic character detection
 */
function calculateCharacterScore(canvas, expectedText) {
  const ctx = canvas.getContext('2d');
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  
  // Analyze writing patterns
  // For lightweight scoring, we use heuristics:
  // - Check for vertical lines (I, l, t, etc.)
  // - Check for curves (o, a, e, etc.)
  // - Check for horizontal lines (t, f, etc.)
  
  // Simple pattern detection
  const hasVerticalLines = detectVerticalLines(canvas, imageData);
  const hasCurves = detectCurves(canvas, imageData);
  const hasHorizontalLines = detectHorizontalLines(canvas, imageData);
  
  // Score based on pattern diversity (more patterns = better)
  let patternScore = 0;
  if (hasVerticalLines) patternScore += 30;
  if (hasCurves) patternScore += 40;
  if (hasHorizontalLines) patternScore += 30;
  
  // Adjust based on expected text characteristics
  const hasVowels = /[aeiou]/.test(expectedText);
  const hasConsonants = /[bcdfghjklmnpqrstvwxyz]/.test(expectedText);
  
  if (hasVowels && hasCurves) patternScore += 10;
  if (hasConsonants && hasVerticalLines) patternScore += 10;
  
  return Math.min(100, patternScore);
}

/**
 * Detect vertical lines in the canvas
 */
function detectVerticalLines(canvas, imageData) {
  const width = canvas.width;
  const height = canvas.height;
  const pixels = imageData.data;
  
  let verticalLineCount = 0;
  
  // Scan columns for vertical lines
  for (let x = 0; x < width; x += 5) {
    let consecutiveDark = 0;
    for (let y = 0; y < height; y++) {
      const idx = (y * width + x) * 4;
      const r = pixels[idx];
      const g = pixels[idx + 1];
      const b = pixels[idx + 2];
      
      if (r < 200 || g < 200 || b < 200) {
        consecutiveDark++;
      } else {
        if (consecutiveDark > height * 0.1) {
          verticalLineCount++;
        }
        consecutiveDark = 0;
      }
    }
  }
  
  return verticalLineCount > 0;
}

/**
 * Detect curves in the canvas
 */
function detectCurves(canvas, imageData) {
  const width = canvas.width;
  const height = canvas.height;
  const pixels = imageData.data;
  
  // Look for circular/curved patterns
  // Check for pixels that form arcs
  let curveRegions = 0;
  
  for (let y = 10; y < height - 10; y += 10) {
    for (let x = 10; x < width - 10; x += 10) {
      // Check 3x3 region for curved pattern
      let darkPixels = 0;
      for (let dy = -5; dy <= 5; dy++) {
        for (let dx = -5; dx <= 5; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
            const idx = (ny * width + nx) * 4;
            const r = pixels[idx];
            if (r < 200) darkPixels++;
          }
        }
      }
      // Curved regions typically have moderate pixel density
      if (darkPixels > 10 && darkPixels < 50) {
        curveRegions++;
      }
    }
  }
  
  return curveRegions > 5;
}

/**
 * Detect horizontal lines in the canvas
 */
function detectHorizontalLines(canvas, imageData) {
  const width = canvas.width;
  const height = canvas.height;
  const pixels = imageData.data;
  
  let horizontalLineCount = 0;
  
  // Scan rows for horizontal lines
  for (let y = 0; y < height; y += 5) {
    let consecutiveDark = 0;
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const r = pixels[idx];
      const g = pixels[idx + 1];
      const b = pixels[idx + 2];
      
      if (r < 200 || g < 200 || b < 200) {
        consecutiveDark++;
      } else {
        if (consecutiveDark > width * 0.1) {
          horizontalLineCount++;
        }
        consecutiveDark = 0;
      }
    }
  }
  
  return horizontalLineCount > 0;
}

/**
 * Calculate shape quality score (25% weight)
 * Analyzes stroke consistency and letter formation
 */
function calculateShapeQuality(canvas) {
  const ctx = canvas.getContext('2d');
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const pixels = imageData.data;
  
  // Analyze stroke consistency
  let strokeWidths = [];
  
  // Sample different regions
  for (let y = 0; y < canvas.height; y += 20) {
    let currentStroke = 0;
    let inStroke = false;
    
    for (let x = 0; x < canvas.width; x++) {
      const idx = (y * canvas.width + x) * 4;
      const r = pixels[idx];
      const isDark = r < 200;
      
      if (isDark && !inStroke) {
        inStroke = true;
        currentStroke = 1;
      } else if (isDark && inStroke) {
        currentStroke++;
      } else if (!isDark && inStroke) {
        strokeWidths.push(currentStroke);
        inStroke = false;
        currentStroke = 0;
      }
    }
  }
  
  // Calculate consistency (lower variance = better)
  if (strokeWidths.length === 0) return 30;
  
  const avgWidth = strokeWidths.reduce((a, b) => a + b, 0) / strokeWidths.length;
  const variance = strokeWidths.reduce((sum, w) => sum + Math.pow(w - avgWidth, 2), 0) / strokeWidths.length;
  const consistency = Math.max(0, 100 - (variance / avgWidth) * 50);
  
  return Math.min(100, consistency + 20); // Base score + consistency bonus
}

/**
 * Calculate clarity and readability score (15% weight)
 */
function calculateClarityScore(canvas, pixels) {
  // Analyze contrast
  let darkPixels = 0;
  let lightPixels = 0;
  let totalPixels = 0;
  
  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];
    const brightness = (r + g + b) / 3;
    
    if (brightness < 150) {
      darkPixels++;
    } else {
      lightPixels++;
    }
    totalPixels++;
  }
  
  // Good contrast = mix of dark and light
  const contrastRatio = darkPixels > 0 && lightPixels > 0 
    ? Math.min(darkPixels, lightPixels) / Math.max(darkPixels, lightPixels)
    : 0;
  
  // Score based on contrast and writing presence
  const writingRatio = darkPixels / totalPixels;
  const clarityScore = Math.min(100, (contrastRatio * 50) + (writingRatio * 50));
  
  return clarityScore;
}

/**
 * Generate feedback based on scores
 */
function generateFeedback(score, lengthScore, characterScore, shapeScore, clarityScore, expectedText) {
  const strengths = [];
  const improvements = [];
  
  // Strengths
  if (score >= 80) {
    strengths.push('Excellent handwriting!');
    strengths.push('Your letters are clear and well-formed');
  } else if (score >= 60) {
    strengths.push('Good effort!');
    strengths.push('Your writing is improving');
  } else {
    strengths.push('Keep practicing!');
  }
  
  if (characterScore >= 70) {
    strengths.push('Good letter recognition');
  }
  if (shapeScore >= 70) {
    strengths.push('Consistent stroke quality');
  }
  if (clarityScore >= 70) {
    strengths.push('Clear and readable');
  }
  
  // Improvements
  if (score < 85) {
    if (lengthScore < 60) {
      improvements.push(`Make sure you write all ${expectedText.length} character(s) in "${expectedText}"`);
    }
    if (characterScore < 60) {
      improvements.push('Focus on forming each letter clearly');
      improvements.push(`Try to match the shape of each letter in "${expectedText}"`);
    }
    if (shapeScore < 60) {
      improvements.push('Work on consistent stroke width');
      improvements.push('Practice smooth, even lines');
    }
    if (clarityScore < 60) {
      improvements.push('Write with more pressure for better visibility');
      improvements.push('Ensure good contrast between writing and paper');
    }
  }
  
  // Default if no specific improvements
  if (improvements.length === 0 && score < 100) {
    improvements.push('Keep practicing to improve your score!');
  }
  
  return { strengths, improvements };
}

/**
 * Get accuracy rating string
 */
function getAccuracyRating(score) {
  if (score >= 90) return 'excellent';
  if (score >= 80) return 'very_good';
  if (score >= 70) return 'good';
  if (score >= 60) return 'fair';
  if (score >= 50) return 'needs_improvement';
  return 'poor';
}

