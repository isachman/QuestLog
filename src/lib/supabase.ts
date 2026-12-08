import { createClient } from "@supabase/supabase-js";
import type { Database } from "../types";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

export const supabaseConfigError =
  supabaseUrl && supabaseKey
    ? null
    : "Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file to enable account sync.";

export const supabase =
  supabaseUrl && supabaseKey
    ? createClient<Database>(supabaseUrl, supabaseKey)
    : null;
