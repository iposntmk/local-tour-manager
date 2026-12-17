// Cloudflare Worker: pings Supabase on a cron so the Free-plan project never pauses.
// Secrets: SUPABASE_URL, SUPABASE_KEY (publishable key — read-only, RLS-protected).

const PATHS = ['/rest/v1/tours?select=id&limit=1', '/auth/v1/health'];

async function ping(env) {
  const headers = { apikey: env.SUPABASE_KEY, Authorization: `Bearer ${env.SUPABASE_KEY}` };
  const results = await Promise.all(
    PATHS.map(async (path) => {
      try {
        const res = await fetch(`${env.SUPABASE_URL}${path}`, { headers });
        return { path, status: res.status, ok: res.status < 500 };
      } catch (e) {
        return { path, status: 0, ok: false, error: String(e) };
      }
    }),
  );
  console.log(JSON.stringify(results));
  return results;
}

export default {
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(
      ping(env).then((results) => {
        if (!results.every((r) => r.ok)) throw new Error('Supabase keep-alive failed');
      }),
    );
  },

  // Manual check: open the worker URL to trigger a ping and see the result.
  async fetch(_request, env) {
    const results = await ping(env);
    return Response.json({ at: new Date().toISOString(), results }, { status: results.every((r) => r.ok) ? 200 : 502 });
  },
};
