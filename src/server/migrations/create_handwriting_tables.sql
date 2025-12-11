-- Handwriting Feature Database Schema
-- Run this script to create the required tables for handwriting levels, sessions, and scores

-- handwriting_levels table
CREATE TABLE IF NOT EXISTS handwriting_levels (
  level_id SERIAL PRIMARY KEY,
  level_name VARCHAR(50) NOT NULL UNIQUE,
  level_order INTEGER NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- handwriting_sessions table
CREATE TABLE IF NOT EXISTS handwriting_sessions (
  session_id SERIAL PRIMARY KEY,
  level_id INTEGER NOT NULL REFERENCES handwriting_levels(level_id) ON DELETE CASCADE,
  expected_text VARCHAR(255) NOT NULL,
  difficulty VARCHAR(20) DEFAULT 'medium',
  session_order INTEGER NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(level_id, session_order)
);

-- handwriting_scores table
CREATE TABLE IF NOT EXISTS handwriting_scores (
  id SERIAL PRIMARY KEY,
  child_id INTEGER NOT NULL,
  level_id INTEGER NOT NULL REFERENCES handwriting_levels(level_id),
  session_id INTEGER NOT NULL REFERENCES handwriting_sessions(session_id),
  score INTEGER NOT NULL CHECK (score >= 0 AND score <= 100),
  accuracy_rating VARCHAR(20),
  feedback_data JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(child_id, level_id, session_id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_handwriting_sessions_level ON handwriting_sessions(level_id);
CREATE INDEX IF NOT EXISTS idx_handwriting_scores_child ON handwriting_scores(child_id);
CREATE INDEX IF NOT EXISTS idx_handwriting_scores_level_session ON handwriting_scores(level_id, session_id);

