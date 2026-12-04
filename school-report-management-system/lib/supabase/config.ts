import { getSupabasePublicConfigIssue, isSupabasePublicConfigured } from './public-config.ts';

export { isSupabasePublicConfigured };

export const SUPABASE_SETUP_MESSAGE = getSupabasePublicConfigIssue()
  ?? 'Supabase public configuration is valid.';
export const TEACHER_SETUP_MESSAGE = 'Teacher accounts and assignments require the server-only SUPABASE_SERVICE_ROLE_KEY in the hosting environment.';
export const TEACHER_SCHEMA_MESSAGE = 'The Supabase database schema is missing or incomplete. Inspect the current schema and migration history, then apply only the missing migrations in supabase/migrations/ in numeric order.';
