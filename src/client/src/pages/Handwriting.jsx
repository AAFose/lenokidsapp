import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Upload, CheckCircle, AlertCircle, Camera, Eraser, Send } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import '../styles/Handwriting.css';

export default function Handwriting() {
  const navigate = useNavigate();
  const { addActivity, updateSkillLevel, addStars } = useAppContext();

  // Target sentence to detect
  const targetSentence = "The quick brown fox jumps over the lazy dog.";

  // State management
  const [activeTab, setActiveTab] = useState('upload');
  const [uploadedFile, setUploadedFile] = useState(null);
  const [uploadedImagePreview, setUploadedImagePreview] = useState(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [handwritingFeedback, setHandwritingFeedback] = useState(null);
  
  // Drawing board state
  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [penColor, setPenColor] = useState('#000000');
  const [penSize, setPenSize] = useState(3);
  const [hasDrawing, setHasDrawing] = useState(false);

  // Initialize and resize canvas
  useEffect(() => {
    const setupCanvas = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      // Set canvas size based on container
      const container = canvas.parentElement;
      if (container) {
        const maxWidth = Math.min(600, container.clientWidth - 40);
        const aspectRatio = 600 / 400;
        const newWidth = maxWidth;
        const newHeight = maxWidth / aspectRatio;
        
        canvas.width = newWidth;
        canvas.height = newHeight;

        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.strokeStyle = penColor;
        ctx.lineWidth = penSize;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
      }
    };

    setupCanvas();
    
    const handleResize = () => {
      setupCanvas();
    };
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [penColor, penSize]);

  // Update canvas drawing settings when color/size changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.strokeStyle = penColor;
    ctx.lineWidth = penSize;
  }, [penColor, penSize]);

  // Get coordinates from event (mouse or touch)
  const getCoordinates = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    let clientX, clientY;
    if (e.touches && e.touches.length > 0) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }
    
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  };

  // Start drawing
  const startDrawing = (e) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const coords = getCoordinates(e);
    
    ctx.beginPath();
    ctx.moveTo(coords.x, coords.y);
    setIsDrawing(true);
    setHasDrawing(true);
  };

  // Draw
  const draw = (e) => {
    e.preventDefault();
    if (!isDrawing) return;
    
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const coords = getCoordinates(e);
    
    ctx.lineTo(coords.x, coords.y);
    ctx.stroke();
  };

  // Stop drawing
  const stopDrawing = () => {
    if (isDrawing) {
      setIsDrawing(false);
    }
  };

  // Clear canvas
  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    setHasDrawing(false);
  };

  // Handle file upload
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file');
      return;
    }

    // Validate file size (5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('File size must be less than 5MB');
      return;
    }

    setUploadedFile(file);
    
    // Create preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setUploadedImagePreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  // Trigger file input
  const triggerFileInput = () => {
    const fileInput = document.getElementById('handwriting-file-input');
    if (fileInput) {
      fileInput.click();
    }
  };

  // Generate feedback based on AI detection
  const generateHandwritingFeedback = (detectedCorrectly, qualityScore) => {
    if (detectedCorrectly) {
      return {
        correct: true,
        score: qualityScore,
        stars: 20,
        skillIncrease: 5,
        title: "Excellent! 🎉",
        message: `Great job! You wrote the sentence correctly: "${targetSentence}"`,
        strengths: [
          'You wrote all the words correctly!',
          'Your handwriting is clear and readable',
          'Good sentence structure'
        ],
        improvements: qualityScore < 85 ? [
          'Try to make your letters more consistent in size',
          'Work on spacing between words'
        ] : [
          'Keep practicing to maintain this quality!'
        ]
      };
    } else {
      return {
        correct: false,
        score: Math.max(50, qualityScore - 20),
        stars: 10,
        skillIncrease: 2,
        title: "Good Try! 💪",
        message: `You're learning! The sentence should be: "${targetSentence}"`,
        strengths: [
          'Your handwriting is improving',
          'Keep practicing!'
        ],
        improvements: [
          'Try to write the exact sentence shown above',
          'Check each word carefully',
          'Practice writing the sentence a few more times'
        ]
      };
    }
  };

  // Shared analysis function - simulates AI detection
  const analyzeHandwriting = (imageData) => {
    setIsProcessing(true);
    setShowFeedback(false);
    setHandwritingFeedback(null);

    // Simulate AI processing with sentence detection
    setTimeout(() => {
      setIsProcessing(false);
      setShowFeedback(true);

      // Simulate AI detection - randomly determine if sentence was written correctly
      // In real implementation, this would use OCR/AI to detect the text
      const detectedCorrectly = Math.random() > 0.3; // 70% chance of correct detection
      const handwritingQuality = Math.floor(Math.random() * 30) + 70; // Score between 70-100
      
      // Generate feedback based on detection
      const feedbackData = generateHandwritingFeedback(detectedCorrectly, handwritingQuality);
      setHandwritingFeedback(feedbackData);

      // Context updates
      if (typeof addStars === 'function') addStars(feedbackData.stars);
      if (typeof addActivity === 'function') {
        addActivity({
          type: 'Handwriting',
          topic: 'Cursive A-E',
          score: feedbackData.score,
          timeSpent: 20,
        });
      }
      if (typeof updateSkillLevel === 'function') {
        updateSkillLevel('Writing', feedbackData.skillIncrease);
      }
    }, 2500);
  };

  // Handle upload submission
  const handleUploadSubmit = () => {
    if (!uploadedFile) return;
    analyzeHandwriting(uploadedFile);
  };

  // Handle drawing submission
  const handleDrawingSubmit = () => {
    if (!hasDrawing) {
      alert('Please draw something before submitting!');
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    const imageData = canvas.toDataURL('image/png');
    analyzeHandwriting(imageData);
  };

  // Reset upload
  const resetUpload = () => {
    setUploadedFile(null);
    setUploadedImagePreview(null);
    setShowFeedback(false);
    setIsProcessing(false);
    setHandwritingFeedback(null);
    const fileInput = document.getElementById('handwriting-file-input');
    if (fileInput) {
      fileInput.value = '';
    }
  };

  // Color options
  const colors = [
    { name: 'Black', value: '#000000' },
    { name: 'Blue', value: '#2563eb' },
    { name: 'Red', value: '#dc2626' },
    { name: 'Green', value: '#16a34a' },
    { name: 'Purple', value: '#9333ea' },
  ];

  // Pen sizes
  const penSizes = [
    { label: 'Small', value: 2 },
    { label: 'Medium', value: 4 },
    { label: 'Large', value: 6 },
  ];

  const handleComplete = () => {
    navigate('/child-dashboard');
  };

  return (
    <div className="hw-page">
      {/* Header */}
      <div className="hw-header">
        <div className="hw-header-inner">
          <Link to="/child-dashboard" className="hw-back-link" aria-label="Back to dashboard">
            <ArrowLeft className="hw-back-icon" />
          </Link>

          <div className="hw-header-info">
            <div className="hw-header-sub">Handwriting Practice</div>
            <div className="hw-header-title">Cursive Letters: A-E</div>
          </div>

          <div className="hw-exercise-meta">Exercise 3 of 10</div>
        </div>
      </div>

      <main className="hw-main">
        <div className="hw-container">
          {/* Instructions */}
          <section className="card hw-instructions">
            <h2 className="card-title">Your Task</h2>

            <div className="task-list">
              <div className="task-sample card-sample">
                <div className="sample-label">Write this sentence on paper:</div>
                <div className="sample-text">"The quick brown fox jumps over the lazy dog."</div>
              </div>

              <div className="task-steps">
                <ol>
                  <li>Write the sentence above on a clean sheet of paper, or use the drawing board</li>
                  <li>Use your best handwriting</li>
                  <li>Take a clear photo of your writing and upload it, or draw directly on the board</li>
                  <li>Submit your work for AI feedback</li>
                </ol>
              </div>
            </div>
          </section>

          {/* Upload & Drawing Area with Tabs */}
          <section className="card hw-upload">
            <h3 className="card-subtitle">Submit Your Work</h3>

            {/* Tab Navigation */}
            <div className="hw-tabs">
              <button
                className={`hw-tab-button ${activeTab === 'upload' ? 'hw-tab-active' : ''}`}
                onClick={() => setActiveTab('upload')}
                type="button"
              >
                <Upload className="hw-tab-icon" />
                Upload Photo
              </button>
              <button
                className={`hw-tab-button ${activeTab === 'draw' ? 'hw-tab-active' : ''}`}
                onClick={() => setActiveTab('draw')}
                type="button"
              >
                <Eraser className="hw-tab-icon" />
                Draw Here
              </button>
            </div>

            {/* Upload Tab Content */}
            {activeTab === 'upload' && (
              <div className="hw-tab-content">
                <input
                  id="handwriting-file-input"
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileChange}
                  style={{ display: 'none' }}
                />

                {!uploadedFile ? (
                  <div className="upload-placeholder" role="button" tabIndex="0" onClick={triggerFileInput}>
                    <Camera className="upload-camera" />
                    <div className="upload-cta">
                      <button className="primary-btn" onClick={triggerFileInput} type="button">
                        <Upload className="upload-icon" />
                        Choose File or Take Photo
                      </button>
                    </div>
                    <p className="upload-note">Supported formats: JPG, PNG • Max size: 5MB</p>
                  </div>
                ) : (
                  <>
                    <div className="upload-preview">
                      <div className="preview-inner">
                        <img src={uploadedImagePreview} alt="Your handwriting" className="preview-image" />
                      </div>
                    </div>

                    <div className="upload-actions">
                      <button className="secondary-btn" onClick={resetUpload} type="button">
                        Replace Photo
                      </button>
                      <button className="primary-btn" onClick={handleUploadSubmit} type="button" disabled={isProcessing}>
                        <Send className="upload-icon" />
                        Submit for Analysis
                      </button>

                      {isProcessing && (
                        <div className="processing">
                          <span className="spinner" aria-hidden="true"></span>
                          <span className="processing-text">AI is analyzing your handwriting...</span>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Drawing Tab Content */}
            {activeTab === 'draw' && (
              <div className="hw-tab-content">
                <div className="hw-drawing-board">
                  {/* Drawing Tools */}
                  <div className="hw-drawing-tools">
                    <div className="hw-tool-group">
                      <div className="hw-tool-label">Color:</div>
                      <div className="hw-color-picker">
                        {colors.map((color) => (
                          <button
                            key={color.value}
                            className={`hw-color-btn ${penColor === color.value ? 'hw-color-active' : ''}`}
                            style={{ backgroundColor: color.value }}
                            onClick={() => setPenColor(color.value)}
                            type="button"
                            aria-label={color.name}
                            title={color.name}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="hw-tool-group">
                      <div className="hw-tool-label">Pen Size:</div>
                      <div className="hw-pen-size">
                        {penSizes.map((size) => (
                          <button
                            key={size.value}
                            className={`hw-size-btn ${penSize === size.value ? 'hw-size-active' : ''}`}
                            onClick={() => setPenSize(size.value)}
                            type="button"
                          >
                            {size.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Canvas */}
                  <div className="hw-canvas-container">
                    <canvas
                      ref={canvasRef}
                      className="hw-canvas"
                      onMouseDown={startDrawing}
                      onMouseMove={draw}
                      onMouseUp={stopDrawing}
                      onMouseLeave={stopDrawing}
                      onTouchStart={startDrawing}
                      onTouchMove={draw}
                      onTouchEnd={stopDrawing}
                    />
                  </div>

                  {/* Canvas Actions */}
                  <div className="hw-canvas-actions">
                    <button className="secondary-btn" onClick={clearCanvas} type="button">
                      <Eraser className="upload-icon" />
                      Clear
                    </button>
                    <button
                      className="primary-btn"
                      onClick={handleDrawingSubmit}
                      type="button"
                      disabled={!hasDrawing || isProcessing}
                    >
                      <Send className="upload-icon" />
                      Submit Drawing
                    </button>

                    {isProcessing && (
                      <div className="processing">
                        <span className="spinner" aria-hidden="true"></span>
                        <span className="processing-text">AI is analyzing your handwriting...</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Feedback Area */}
          {showFeedback && handwritingFeedback && (
            <section className="card hw-feedback animate-fade">
              <h3 className="card-title">Your Feedback</h3>

              <div className="result-overall">
                {handwritingFeedback.correct ? (
                  <CheckCircle className="result-icon" style={{ color: '#059669' }} />
                ) : (
                  <AlertCircle className="result-icon" style={{ color: '#d97706' }} />
                )}
                <div className="result-body">
                  <div className="result-title">{handwritingFeedback.title}</div>
                  <div className="result-desc">
                    {handwritingFeedback.message}
                  </div>

                  <div className="result-stats">
                    <div className="stat">
                      <div className="stat-label">Score</div>
                      <div className="stat-value">{handwritingFeedback.score}/100</div>
                    </div>
                    <div className="stat">
                      <div className="stat-label">Stars Earned</div>
                      <div className="stat-value plus">+{handwritingFeedback.stars}</div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="detailed-feedback">
                <div className="feedback-block">
                  <div className="feedback-title">What you did well:</div>
                  <ul className="feedback-list">
                    {handwritingFeedback.strengths.map((item, idx) => (
                      <li key={idx} className="feedback-item">
                        <CheckCircle className="feedback-check" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="feedback-block bordered">
                  <div className="feedback-title">Areas to improve:</div>
                  <ul className="feedback-list">
                    {handwritingFeedback.improvements.map((item, idx) => (
                      <li key={idx} className="feedback-item">
                        <AlertCircle className="feedback-alert" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="feedback-actions">
                <button className="secondary-btn full" onClick={() => window.location.reload()}>
                  Try Another Exercise
                </button>
                <button className="primary-btn full" onClick={handleComplete}>
                  Complete & Return
                </button>
              </div>
            </section>
          )}

          {/* Tips */}
          {!showFeedback && (
            <section className="card hw-tips">
              <div className="tips-label">💡 Tips for Better Handwriting</div>
              <ul className="tips-list">
                <li>Hold your pencil comfortably</li>
                <li>Keep consistent letter sizes</li>
                <li>Practice daily for best results</li>
                <li>Make sure the photo is clear and well-lit</li>
              </ul>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
