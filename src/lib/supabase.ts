import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type UserRole = 'producer' | 'enterprise' | 'verifier';

export interface Profile {
  id: string;
  full_name: string;
  role: UserRole;
  email: string;
  created_at: string;
  updated_at: string;
}

export interface Producer {
  id: string;
  user_id: string;
  producer_id_number: string;
  hectares: number;
  cane_variety: string;
  location_municipality: string;
  location_state: string;
  is_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface Report {
  id: string;
  producer_id: string;
  report_month: string;
  water_used_m3: number;
  avg_temperature_celsius: number;
  agrochemicals_used: boolean;
  agrochemical_type: string;
  reported_hectares: number;
  cane_variety: string;
  evidence_url: string;
  status: 'pending' | 'approved' | 'rejected';
  verifier_notes: string;
  certificate_number: string;
  created_at: string;
  updated_at: string;
}

export interface Certificate {
  id: string;
  report_id: string;
  producer_id: string;
  certificate_number: string;
  co2_reduced_tons: number;
  hectares: number;
  certifier_name: string;
  blockchain_hash: string;
  issued_at: string;
  is_sold: boolean;
  created_at: string;
}

export interface Token {
  id: string;
  certificate_id: string;
  producer_id: string;
  price_usd: number;
  is_available: boolean;
  created_at: string;
}

export interface Purchase {
  id: string;
  token_id: string;
  enterprise_id: string;
  certificate_id: string;
  price_paid_usd: number;
  blockchain_hash: string;
  purchased_at: string;
  created_at: string;
}
