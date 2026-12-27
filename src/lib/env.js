// Frontend environment configuration.
// Only PUBLIC values belong here. Secrets (Groq key, Clerk secret) are
// server-side Cloudflare bindings and must never appear in this bundle.

export const CLERK_PUBLISHABLE_KEY =
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY ||
  'pk_test_c2V0dGxpbmctcGFuZ29saW4tMTQ5Ny5jbGVyay5hY2NvdW50cy5kZXYk';
