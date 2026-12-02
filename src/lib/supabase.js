import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://ygztpqpjighvbvcuxrtm.supabase.co'
const SUPABASE_KEY = 'sb_publishable_AUjxlUSagF4b-WzTAea7eA_idr1PacW'

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)