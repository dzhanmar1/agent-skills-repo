import { createClient } from '@supabase/supabase-js'

export type AISkillCommand = {
  title: string;
  command: string;
  is_favorite?: boolean;
};

export type AISkill = {
  id: string;
  name: string;
  description: string;
  repo_url: string;
  category: string;
  install_command?: string;
  is_favorite?: boolean;
  commands: AISkillCommand[];
  created_at: string;
};

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
