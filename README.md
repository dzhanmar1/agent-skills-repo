# Minimal IDE: AI Skills Base

A heavily polished, minimal IDE-style dashboard for organizing, viewing, and managing AI prompts, tools, and commands. 
Features a dual-pane split editor, native dark mode, smooth layout transitions (via Framer Motion), and instant Supabase syncing.

## Features
- **Strict IDE Aesthetics**: Absolute darkness (`#000`), monospace typography, and layout-driven UI. No glassmorphism, no bouncy springs.
- **Split-Pane Editor**: Edit metadata on the left, manage terminal commands on the right.
- **Smart Favorites**: Pin commands and skills with instantaneous optimistic UI updates.
- **AI Auto-Fill**: Auto-generate skill structures directly from a GitHub repository URL using the Gemini API.
- **Variables Parsing**: Automatically detects and lets you fill in `{{variables}}`, `<vars>`, and `[vars]` inside your commands.

## Deploy Your Own

You can easily deploy your own version of this app for free using Vercel and Supabase.

### 1. Database Setup (Supabase)
1. Create a new project on [Supabase](https://supabase.com).
2. Go to the **SQL Editor** and run the contents of `supabase_schema.sql` to create the required table:
```sql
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
ALTER TABLE ai_skills DISABLE ROW LEVEL SECURITY;
```

### 2. Environment Variables
Rename `.env.example` to `.env.local` and add your keys:
- `NEXT_PUBLIC_SUPABASE_URL`: Your Supabase Project URL.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Your Supabase Project API Key.
- `NEXT_PUBLIC_GEMINI_API_KEY`: A [Google Gemini API Key](https://aistudio.google.com/app/apikey) for the Auto-fill feature.

### 3. Deploy to Vercel
[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fdzhanmar1%2Fskillpin&env=NEXT_PUBLIC_SUPABASE_URL,NEXT_PUBLIC_SUPABASE_ANON_KEY,NEXT_PUBLIC_GEMINI_API_KEY)

Alternatively, deploy via CLI:
```bash
npm install
npx vercel --prod
```

## Development
To run locally:
```bash
npm install
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.
