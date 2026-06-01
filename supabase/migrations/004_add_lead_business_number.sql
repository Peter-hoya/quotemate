-- Add business_number column to leads table
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS business_number TEXT;
