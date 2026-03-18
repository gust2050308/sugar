/*
  # CaneCarbon Platform Schema

  1. New Tables
    - `profiles`
      - `id` (uuid, primary key) - Links to auth.users
      - `full_name` (text) - User's full name
      - `role` (text) - User role: 'producer', 'enterprise', 'verifier'
      - `email` (text) - Contact email
      - `created_at` (timestamptz) - Account creation timestamp
      - `updated_at` (timestamptz) - Last update timestamp
    
    - `producers`
      - `id` (uuid, primary key)
      - `user_id` (uuid) - Foreign key to profiles
      - `producer_id_number` (text) - RFC or government ID
      - `hectares` (decimal) - Total cultivated hectares
      - `cane_variety` (text) - Type of sugarcane
      - `location_municipality` (text) - Municipality location
      - `location_state` (text) - State location
      - `is_verified` (boolean) - Verification status
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `reports`
      - `id` (uuid, primary key)
      - `producer_id` (uuid) - Foreign key to producers
      - `report_month` (date) - Month of the report
      - `water_used_m3` (decimal) - Water usage in cubic meters
      - `avg_temperature_celsius` (decimal) - Average temperature
      - `agrochemicals_used` (boolean) - Whether agrochemicals were used
      - `agrochemical_type` (text) - Type of agrochemicals if used
      - `reported_hectares` (decimal) - Hectares in this report
      - `cane_variety` (text) - Variety reported
      - `evidence_url` (text) - URL to evidence files
      - `status` (text) - Status: 'pending', 'approved', 'rejected'
      - `verifier_notes` (text) - Notes from verifier
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `certificates`
      - `id` (uuid, primary key)
      - `report_id` (uuid) - Foreign key to reports
      - `producer_id` (uuid) - Foreign key to producers
      - `certificate_number` (text) - Unique certificate number
      - `co2_reduced_tons` (decimal) - CO2 reduced (default 10)
      - `hectares` (decimal) - Hectares certified
      - `certifier_name` (text) - Certifying organization
      - `blockchain_hash` (text) - Stellar transaction hash
      - `issued_at` (timestamptz) - Certificate issue date
      - `is_sold` (boolean) - Whether token is sold
      - `created_at` (timestamptz)
    
    - `tokens`
      - `id` (uuid, primary key)
      - `certificate_id` (uuid) - Foreign key to certificates
      - `producer_id` (uuid) - Foreign key to producers
      - `price_usd` (decimal) - Token price in USD
      - `is_available` (boolean) - Availability for purchase
      - `created_at` (timestamptz)
    
    - `purchases`
      - `id` (uuid, primary key)
      - `token_id` (uuid) - Foreign key to tokens
      - `enterprise_id` (uuid) - Foreign key to profiles (enterprise)
      - `certificate_id` (uuid) - Foreign key to certificates
      - `price_paid_usd` (decimal) - Price paid
      - `blockchain_hash` (text) - Purchase transaction hash
      - `purchased_at` (timestamptz) - Purchase timestamp
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users based on roles
    - Producers can read/update their own data
    - Enterprises can read marketplace and their purchases
    - Verifiers can read/update reports and create certificates
*/

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  role text NOT NULL CHECK (role IN ('producer', 'enterprise', 'verifier')),
  email text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Create producers table
CREATE TABLE IF NOT EXISTS producers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  producer_id_number text NOT NULL,
  hectares decimal(10, 2) NOT NULL DEFAULT 0,
  cane_variety text NOT NULL DEFAULT '',
  location_municipality text NOT NULL DEFAULT '',
  location_state text NOT NULL DEFAULT '',
  is_verified boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE producers ENABLE ROW LEVEL SECURITY;

-- Create reports table
CREATE TABLE IF NOT EXISTS reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  producer_id uuid REFERENCES producers(id) ON DELETE CASCADE,
  report_month date NOT NULL,
  water_used_m3 decimal(10, 2) DEFAULT 0,
  avg_temperature_celsius decimal(5, 2) DEFAULT 0,
  agrochemicals_used boolean DEFAULT false,
  agrochemical_type text DEFAULT '',
  reported_hectares decimal(10, 2) NOT NULL,
  cane_variety text NOT NULL,
  evidence_url text DEFAULT '',
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  verifier_notes text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE reports ENABLE ROW LEVEL SECURITY;

-- Create certificates table
CREATE TABLE IF NOT EXISTS certificates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid REFERENCES reports(id) ON DELETE CASCADE,
  producer_id uuid REFERENCES producers(id) ON DELETE CASCADE,
  certificate_number text UNIQUE NOT NULL,
  co2_reduced_tons decimal(10, 2) DEFAULT 10,
  hectares decimal(10, 2) NOT NULL,
  certifier_name text DEFAULT 'Protocolo Tucán',
  blockchain_hash text DEFAULT '',
  issued_at timestamptz DEFAULT now(),
  is_sold boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE certificates ENABLE ROW LEVEL SECURITY;

-- Create tokens table
CREATE TABLE IF NOT EXISTS tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  certificate_id uuid REFERENCES certificates(id) ON DELETE CASCADE,
  producer_id uuid REFERENCES producers(id) ON DELETE CASCADE,
  price_usd decimal(10, 2) NOT NULL DEFAULT 50.00,
  is_available boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE tokens ENABLE ROW LEVEL SECURITY;

-- Create purchases table
CREATE TABLE IF NOT EXISTS purchases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token_id uuid REFERENCES tokens(id) ON DELETE CASCADE,
  enterprise_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  certificate_id uuid REFERENCES certificates(id) ON DELETE CASCADE,
  price_paid_usd decimal(10, 2) NOT NULL,
  blockchain_hash text DEFAULT '',
  purchased_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE purchases ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Producers policies
CREATE POLICY "Producers can view own data"
  ON producers FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid() OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('verifier', 'enterprise'))
  );

CREATE POLICY "Producers can insert own data"
  ON producers FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Producers can update own data"
  ON producers FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Reports policies
CREATE POLICY "Producers can view own reports"
  ON reports FOR SELECT
  TO authenticated
  USING (
    producer_id IN (SELECT id FROM producers WHERE user_id = auth.uid()) OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'verifier')
  );

CREATE POLICY "Producers can insert own reports"
  ON reports FOR INSERT
  TO authenticated
  WITH CHECK (producer_id IN (SELECT id FROM producers WHERE user_id = auth.uid()));

CREATE POLICY "Producers can update own reports"
  ON reports FOR UPDATE
  TO authenticated
  USING (producer_id IN (SELECT id FROM producers WHERE user_id = auth.uid()))
  WITH CHECK (producer_id IN (SELECT id FROM producers WHERE user_id = auth.uid()));

CREATE POLICY "Verifiers can update reports"
  ON reports FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'verifier'))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'verifier'));

-- Certificates policies
CREATE POLICY "Anyone can view certificates"
  ON certificates FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Verifiers can insert certificates"
  ON certificates FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'verifier'));

CREATE POLICY "Verifiers can update certificates"
  ON certificates FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'verifier'))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'verifier'));

-- Tokens policies
CREATE POLICY "Anyone can view available tokens"
  ON tokens FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Verifiers can insert tokens"
  ON tokens FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'verifier'));

CREATE POLICY "System can update tokens"
  ON tokens FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Purchases policies
CREATE POLICY "Enterprises can view own purchases"
  ON purchases FOR SELECT
  TO authenticated
  USING (
    enterprise_id = auth.uid() OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'verifier')
  );

CREATE POLICY "Enterprises can insert purchases"
  ON purchases FOR INSERT
  TO authenticated
  WITH CHECK (enterprise_id = auth.uid());

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_producers_user_id ON producers(user_id);
CREATE INDEX IF NOT EXISTS idx_reports_producer_id ON reports(producer_id);
CREATE INDEX IF NOT EXISTS idx_reports_status ON reports(status);
CREATE INDEX IF NOT EXISTS idx_certificates_producer_id ON certificates(producer_id);
CREATE INDEX IF NOT EXISTS idx_tokens_is_available ON tokens(is_available);
CREATE INDEX IF NOT EXISTS idx_purchases_enterprise_id ON purchases(enterprise_id);