/**
 * Bounded in-memory TTL cache for hot read-only lookups on single-instance hosting.
 */
function createTtlCache({ ttlMs = 30_000, maxEntries = 500 } = {}) {
  const store = new Map()

  const get = (key) => {
    const entry = store.get(key)
    if (!entry) return undefined
    if (entry.expiresAt <= Date.now()) {
      store.delete(key)
      return undefined
    }
    return entry.value
  }

  const set = (key, value, customTtlMs) => {
    if (store.size >= maxEntries && !store.has(key)) {
      const oldestKey = store.keys().next().value
      if (oldestKey !== undefined) store.delete(oldestKey)
    }
    store.set(key, {
      value,
      expiresAt: Date.now() + (customTtlMs ?? ttlMs),
    })
    return value
  }

  const del = (key) => {
    store.delete(key)
  }

  const deleteByPrefix = (prefix) => {
    for (const key of store.keys()) {
      if (String(key).startsWith(prefix)) {
        store.delete(key)
      }
    }
  }

  const clear = () => {
    store.clear()
  }

  return { get, set, delete: del, deleteByPrefix, clear }
}

module.exports = { createTtlCache }
