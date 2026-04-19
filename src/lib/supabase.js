// DUMMY SUPABASE CLIENT
// Supabase has been removed in favor of Spring Boot + PostgreSQL.
// This is a stub to prevent compilation errors in dashboards until Phase 2 (Data Migration) is complete.

export const supabase = {
  auth: {
    getSession: () => Promise.resolve({ data: { session: null } }),
    signOut: () => Promise.resolve()
  },
  from: (table) => {
    const chain = {
      select: () => chain,
      eq: () => chain,
      order: () => chain,
      limit: () => chain,
      single: () => Promise.resolve({ data: null, error: null }),
      insert: () => chain,
      update: () => chain
    };
    // Pretend any promise resolves to empty arrays so maps don't crash
    chain.then = (resolve) => resolve({ data: [], error: null });
    return chain;
  }
}
