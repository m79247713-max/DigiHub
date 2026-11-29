import { createClient } from "@supabase/supabase-js";

// A publishable key is designed for browser/mobile clients. Never place a
// Supabase secret/service-role key in this project.
const projectUrl = import.meta.env.VITE_SUPABASE_URL || "https://cxhoyoeqmgnbsbpnkqsc.supabase.co";
const publishableKey = import.meta.env.VITE_SUPABASE_ANON_KEY || "sb_publishable_Y2Je55GVb2giM1pjW_kcWw_HvhDCZKu";

export const supabase = createClient(projectUrl, publishableKey, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});
