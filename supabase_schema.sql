-- Run this script in the Supabase SQL Editor to create the notes table

CREATE TABLE notes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  category TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Disable Row Level Security temporarily for prototype purposes
-- (Alternatively, you can enable RLS and create public policies)
ALTER TABLE notes DISABLE ROW LEVEL SECURITY;
