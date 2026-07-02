-- Create hospital_policies table
CREATE TABLE IF NOT EXISTS hospital_policies (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL DEFAULT 'Hospital Policies',
  description TEXT DEFAULT 'Hospital rules and guidelines',
  file_path TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create index on updated_at for sorting
CREATE INDEX IF NOT EXISTS idx_hospital_policies_updated_at ON hospital_policies(updated_at DESC);
