// Supabase ids are UUIDs, so the browser generates real UUIDs too.
export const uid = (): string => crypto.randomUUID();
