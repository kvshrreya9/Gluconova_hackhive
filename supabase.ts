import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://your-project-url.supabase.co'
const supabaseKey = 'your-anon-key'

export const supabase = createClient(supabaseUrl, supabaseKey)

export type GlucoseReading = {
  id: string
  user_id: string
  glucose_level: number
  reading_time: string
  notes?: string
  created_at: string
}

export type Profile = {
  id: string
  email: string
  full_name?: string
  created_at: string
  updated_at: string
}