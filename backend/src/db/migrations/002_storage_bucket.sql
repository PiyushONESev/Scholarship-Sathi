-- Idempotent private Supabase Storage bucket configuration for uploaded documents
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'scholarship-documents',
  'scholarship-documents',
  FALSE,
  5242880,
  ARRAY['application/pdf', 'text/plain', 'text/markdown', 'text/x-markdown']
)
ON CONFLICT (id) DO NOTHING;
