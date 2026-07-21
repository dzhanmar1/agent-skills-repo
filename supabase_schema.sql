-- Run this script in the Supabase SQL Editor

CREATE TABLE ai_skills (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  repo_url TEXT,
  category TEXT,
  install_command TEXT,
  is_favorite BOOLEAN DEFAULT false,
  commands JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- If the table already exists, run this to update it:
-- ALTER TABLE ai_skills ADD COLUMN IF NOT EXISTS install_command TEXT;

ALTER TABLE ai_skills DISABLE ROW LEVEL SECURITY;
