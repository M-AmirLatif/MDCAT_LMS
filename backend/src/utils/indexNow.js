const INDEXNOW_KEY = process.env.INDEXNOW_KEY || 'b596f408061a4cceafb0991861662f71'
const SITE_HOST = 'www.acemdcat.com'

/**
 * Notify IndexNow-compatible search engines (Bing, Yandex, DuckDuckGo) about
 * newly published or updated public URLs without blocking the HTTP response.
 */
async function pingIndexNow(paths = []) {
  try {
    if (!Array.isArray(paths) || paths.length === 0 || typeof fetch !== 'function') return

    const urlList = [...new Set(paths)]
      .filter((item) => typeof item === 'string' && item.trim())
      .map((item) => (item.startsWith('http') ? item : `https://${SITE_HOST}${item.startsWith('/') ? '' : '/'}${item}`))

    if (urlList.length === 0) return

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 4000)

    await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        host: SITE_HOST,
        key: INDEXNOW_KEY,
        keyLocation: `https://${SITE_HOST}/${INDEXNOW_KEY}.txt`,
        urlList,
      }),
      signal: controller.signal,
    }).finally(() => clearTimeout(timer))
  } catch (error) {
    // Non-fatal: never interrupt admin publishing if IndexNow is unreachable
    console.warn('IndexNow ping skipped:', error?.message || error)
  }
}

module.exports = { pingIndexNow }
