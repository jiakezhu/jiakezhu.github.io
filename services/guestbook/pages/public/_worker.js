const paths = new Set(['/notes', '/review']);
const clientIPHeader = 'X-Notes-Client-IP';

export default {
  fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (!paths.has(pathname)) {
      if (pathname === '/robots.txt') return env.ASSETS.fetch(request);
      return new Response('Not found', { status: 404 });
    }
    const headers = new Headers(request.headers);
    // Overwrite any visitor-supplied value with Cloudflare's ingress address.
    headers.set(clientIPHeader, headers.get('CF-Connecting-IP') || 'unknown');
    return env.NOTES.fetch(new Request(request, { headers }));
  }
};
