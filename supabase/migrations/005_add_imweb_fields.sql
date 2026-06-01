-- Add imweb specific fields to leads table
ALTER TABLE leads ADD COLUMN IF NOT EXISTS development_type text DEFAULT 'imweb';
ALTER TABLE leads ADD COLUMN IF NOT EXISTS imweb_account text;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS imweb_plan text;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS design_type text;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS pg_integration text;
