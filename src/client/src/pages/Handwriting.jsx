import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Upload, CheckCircle, AlertCircle, Camera } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import '../styles/Handwriting.css';

export default function Handwriting() {
  const navigate = useNavigate();
  const { addActivity, updateSkillLevel, addStars } = useAppContext();

  const [uploadedImage, setUploadedImage] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleUpload = () => {
    setUploadedImage(true);
    setIsProcessing(true);

    // Simulate AI processing
    setTimeout(() => {
      setIsProcessing(false);
      setShowFeedback(true);

      // Context updates
      if (typeof addStars === 'function') addStars(15);
      if (typeof addActivity === 'function') {
        addActivity({
          type: 'Handwriting',
          topic: 'Cursive A-E',
          score: 85,
          timeSpent: 20,
        });
      }
      if (typeof updateSkillLevel === 'function') updateSkillLevel('Writing', 3);
    }, 2500);
  };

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
                  <li>Write the sentence above on a clean sheet of paper</li>
                  <li>Use your best handwriting</li>
                  <li>Take a clear photo of your writing</li>
                  <li>Upload the photo below for AI feedback</li>
                </ol>
              </div>
            </div>
          </section>

          {/* Upload Area */}
          <section className="card hw-upload">
            <h3 className="card-subtitle">Upload Your Work</h3>

            {!uploadedImage ? (
              <div className="upload-placeholder" role="button" tabIndex="0" onClick={handleUpload}>
                <Camera className="upload-camera" />
                <div className="upload-cta">
                  <button className="primary-btn" onClick={handleUpload} type="button">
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
                    <div className="preview-text">Your handwriting photo</div>
                  </div>
                </div>

                <div className="upload-actions">
                  <button
                    className="secondary-btn"
                    onClick={() => {
                      setUploadedImage(false);
                      setShowFeedback(false);
                      setIsProcessing(false);
                    }}
                  >
                    Replace Photo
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
          </section>

          {/* Feedback Area */}
          {showFeedback && (
            <section className="card hw-feedback animate-fade">
              <h3 className="card-title">Your Feedback</h3>

              <div className="result-overall">
                <CheckCircle className="result-icon" />
                <div className="result-body">
                  <div className="result-title">Great work! 🎉</div>
                  <div className="result-desc">
                    Your handwriting is clear and legible. Keep practicing to improve even more!
                  </div>

                  <div className="result-stats">
                    <div className="stat">
                      <div className="stat-label">Score</div>
                      <div className="stat-value">85/100</div>
                    </div>
                    <div className="stat">
                      <div className="stat-label">Stars Earned</div>
                      <div className="stat-value plus">+15</div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="detailed-feedback">
                <div className="feedback-block">
                  <div className="feedback-title">What you did well:</div>
                  <ul className="feedback-list">
                    {['Letter spacing is consistent', 'Letters are properly sized', 'Good line alignment'].map(
                      (item, idx) => (
                        <li key={idx} className="feedback-item">
                          <CheckCircle className="feedback-check" />
                          <span>{item}</span>
                        </li>
                      )
                    )}
                  </ul>
                </div>

                <div className="feedback-block bordered">
                  <div className="feedback-title">Areas to improve:</div>
                  <ul className="feedback-list">
                    {["Try to make your \"o\" letters more round", 'The word "jumps" needs a bit more spacing from "fox"'].map(
                      (item, idx) => (
                        <li key={idx} className="feedback-item">
                          <AlertCircle className="feedback-alert" />
                          <span>{item}</span>
                        </li>
                      )
                    )}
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
