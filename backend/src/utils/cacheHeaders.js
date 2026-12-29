/**
 * Apply public CDN / Cloudflare / Vercel Edge cache headers while keeping
 * authenticated requests private and uncached at shared proxies.
 */
function setEdgeCacheHeaders(res, { maxAge = 60, sMaxAge = 300, staleWhileRevalidate = 86400 } = {}) {
  const policy = `public, max-age=${maxAge}, s-maxage=${sMaxAge}, stale-while-revalidate=${staleWhileRevalidate}`
  const edgePolicy = `public, s-maxage=${sMaxAge}, stale-while-revalidate=${staleWhileRevalidate}`
  res.set('Cache-Control', policy)
  res.set('CDN-Cache-Control', edgePolicy)
  res.set('Vercel-CDN-Cache-Control', edgePolicy)
  res.vary('Authorization')
}

function cacheAnonymousEdge(options = {}) {
  return (req, res, next) => {
    if ((req.method === 'GET' || req.method === 'HEAD') && !req.headers.authorization && !req.user) {
      setEdgeCacheHeaders(res, options)
    } else {
      res.set('Cache-Control', 'private, no-store')
      res.vary('Authorization')
    }
    next()
  }
}

module.exports = { setEdgeCacheHeaders, cacheAnonymousEdge }
