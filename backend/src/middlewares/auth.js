const jwt = require('jsonwebtoken')
const User = require('../models/User')
const { createTtlCache } = require('../utils/memoryCache')

const authUserCache = createTtlCache({ ttlMs: 60_000, maxEntries: 1000 })

const JWT_ERROR_NAMES = new Set(['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError'])
const handleAuthCatch = (res, error) => {
  if (JWT_ERROR_NAMES.has(error?.name)) {
    return res.status(401).json({ error: 'Not authorized to access this route' })
  }
  console.error('Auth middleware transient/DB error:', error?.message)
  res.set('Retry-After', '1')
  return res.status(503).json({
    error: 'The service is temporarily unavailable. Please retry in a moment.',
    code: 'DB_UNAVAILABLE',
  })
}

exports.invalidateAuthUserCache = (userId) => {
  if (!userId) return
  authUserCache.delete(String(userId))
}

const findAuthUserById = async (userId) => {
  const key = String(userId)
  const cached = authUserCache.get(key)
  if (cached !== undefined) return cached

  const user = await User.findById(userId)
    .select('+activeSessionId')
    .populate('role', 'name')

  if (user) {
    authUserCache.set(key, user)
  }
  return user
}

// ==================== PROTECT ROUTE (Verify JWT) ====================
// Lightweight version: populates role name only (single populate, no nested permissions).
// Sufficient for most endpoints that only need role-based checks.
exports.protect = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1]

    if (!token) {
      return res
        .status(401)
        .json({ error: 'Not authorized to access this route' })
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET)

    // Lightweight: populate role name only (covers role-based authorize checks)
    const user = await findAuthUserById(decoded.id)

    if (!user) {
      return res.status(401).json({ error: 'User no longer exists' })
    }
    if (user.isActive === false) {
      return res.status(403).json({ error: 'Account is deactivated' })
    }

    // Single-device enforcement: students only
    const roleName =
      user.role?.name === 'superadmin' ? 'admin' : user.role?.name
    if (roleName === 'teacher' && user.status !== 'active') {
      const teacherStatusMessage =
        user.status === 'rejected'
          ? 'Your teacher account request was rejected. Please contact admin.'
          : user.status === 'restricted'
            ? 'Your teacher account has been restricted by admin. Please contact admin.'
            : 'Your teacher account is pending admin approval.'
      return res.status(403).json({
        error: teacherStatusMessage,
      })
    }
    if (roleName === 'student' && decoded.sessionId) {
      if (
        user.activeSessionId &&
        user.activeSessionId !== decoded.sessionId
      ) {
        return res.status(401).json({
          error: 'SESSION_SUPERSEDED',
          message:
            'Your account was signed in on another device. Please log in again.',
        })
      }
    }

    req.user = user
    next()
  } catch (error) {
    handleAuthCatch(res, error)
  }
}

// ==================== OPTIONAL PROTECT (Guest or Logged In) ====================
// Decodes JWT if provided; if absent, invalid or expired, sets req.user = null
// and continues without throwing 401 error.
exports.optionalProtect = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1]
    if (!token) {
      req.user = null
      return next()
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    const user = await findAuthUserById(decoded.id)

    if (!user || user.isActive === false) {
      req.user = null
      return next()
    }

    req.user = user
    next()
  } catch (error) {
    req.user = null
    next()
  }
}


// ==================== PROTECT WITH PERMISSIONS (Full Hydration) ====================
// Deep version: populates role → permissions. Only use on routes that check
// granular permission names (not just role-based authorize).
exports.protectWithPermissions = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1]

    if (!token) {
      return res
        .status(401)
        .json({ error: 'Not authorized to access this route' })
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET)

    // Full hydration: populate role with nested permissions
    const user = await User.findById(decoded.id)
      .select('+activeSessionId')
      .populate({
        path: 'role',
        populate: { path: 'permissions' },
      })

    if (!user) {
      return res.status(401).json({ error: 'User no longer exists' })
    }
    if (user.isActive === false) {
      return res.status(403).json({ error: 'Account is deactivated' })
    }

    // Single-device enforcement: students only
    const roleName =
      user.role?.name === 'superadmin' ? 'admin' : user.role?.name
    if (roleName === 'teacher' && user.status !== 'active') {
      const teacherStatusMessage =
        user.status === 'rejected'
          ? 'Your teacher account request was rejected. Please contact admin.'
          : user.status === 'restricted'
            ? 'Your teacher account has been restricted by admin. Please contact admin.'
            : 'Your teacher account is pending admin approval.'
      return res.status(403).json({
        error: teacherStatusMessage,
      })
    }
    if (roleName === 'student' && decoded.sessionId) {
      if (
        user.activeSessionId &&
        user.activeSessionId !== decoded.sessionId
      ) {
        return res.status(401).json({
          error: 'SESSION_SUPERSEDED',
          message:
            'Your account was signed in on another device. Please log in again.',
        })
      }
    }

    req.user = user
    next()
  } catch (error) {
    handleAuthCatch(res, error)
  }
}

// ==================== AUTHORIZE PERMISSIONS ====================
exports.authorize = (...requiredPermissions) => {
  return (req, res, next) => {
    const rawRoleName = req.user?.role?.name || null
    const roleName = rawRoleName === 'superadmin' ? 'admin' : rawRoleName
    const knownRoles = new Set(['student', 'teacher', 'admin'])
    const onlyRoles =
      requiredPermissions.length > 0 &&
      requiredPermissions.every((p) => knownRoles.has(p))

    // Back-compat: some routes pass role names instead of permission names
    if (onlyRoles) {
      if (!roleName) {
        return res.status(403).json({ error: 'Not authorized, role missing' })
      }
      if (!requiredPermissions.includes(roleName)) {
        return res.status(403).json({ error: 'Not authorized for this role' })
      }
      return next()
    }

    if (!req.user.role || !req.user.role.permissions) {
      return res
        .status(403)
        .json({ error: 'Not authorized, no permissions found' })
    }

    // Extract all permission names user possesses
    const userPermissionNames = req.user.role.permissions.map((p) => p.name)

    // Check if user has ALL the required permissions
    const hasAccess = requiredPermissions.every((rp) =>
      userPermissionNames.includes(rp),
    )

    if (!hasAccess) {
      return res
        .status(403)
        .json({
          error: `Not authorized. Requires permissions: ${requiredPermissions.join(', ')}`,
        })
    }

    next()
  }
}
