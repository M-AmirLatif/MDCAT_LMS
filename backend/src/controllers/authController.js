const User = require('../models/User')
const Role = require('../models/Role')
const jwt = require('jsonwebtoken')
const crypto = require('crypto')
const bcrypt = require('bcryptjs')
const { sendOtpEmail, sendEmail } = require('../utils/email')
const { OAuth2Client } = require('google-auth-library')
const {
  normalizeSubject,
  normalizeSubjects,
  getTeacherSubjects,
} = require('../utils/teacherSubjects')
const { invalidateAuthUserCache } = require('../middlewares/auth')
const { logActivity } = require('../utils/activityLogger')
const { createTtlCache } = require('../utils/memoryCache')

const roleCache = createTtlCache({ ttlMs: 5 * 60 * 1000, maxEntries: 20 })

const getCachedRoleByName = async (name) => {
  const key = `name:${name}`
  const cached = roleCache.get(key)
  if (cached !== undefined) return cached
  const roleDoc = await Role.findOne({ name }).lean()
  if (roleDoc) {
    roleCache.set(key, roleDoc)
    roleCache.set(`id:${roleDoc._id}`, roleDoc)
  }
  return roleDoc
}

const getCachedRoleById = async (id) => {
  if (!id) return null
  const key = `id:${id}`
  const cached = roleCache.get(key)
  if (cached !== undefined) return cached
  const roleDoc = await Role.findById(id).lean()
  if (roleDoc) {
    roleCache.set(key, roleDoc)
    roleCache.set(`name:${roleDoc.name}`, roleDoc)
  }
  return roleDoc
}

const fetchWithTimeout = async (url, options = {}, timeoutMs = 8000) => {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  timer.unref?.()
  try {
    return await fetch(url, { ...options, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

const OTP_EXPIRY_MINUTES = 10
const isDev = process.env.NODE_ENV !== 'production'
const allowDebugOtp = isDev && process.env.ALLOW_DEBUG_OTP === 'true'
const otpDisabledMessage = 'Email OTP is disabled. Please use Google sign-in.'

const ALLOWLISTED_ADMIN_GOOGLE_EMAILS = new Set([
  'mashalandmedical4302@gmail.com',
  ...String(process.env.ADMIN_GOOGLE_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
])

const googleClientIds = (process.env.GOOGLE_CLIENT_ID || '')
  .split(',')
  .map((v) => v.trim())
  .filter(Boolean)

const googleClient = googleClientIds.length ? new OAuth2Client() : null
const DEFAULT_JWT_EXPIRE = '7d'

const getJwtSecret = () => {
  return (
    process.env.JWT_SECRET ||
    'mdcat-lms-development-secret-change-in-production'
  )
}

const getJwtExpire = () => {
  const value = process.env.JWT_EXPIRE
  if (typeof value === 'number') return value
  if (typeof value !== 'string') return DEFAULT_JWT_EXPIRE

  const trimmed = value.trim()
  if (!trimmed) return DEFAULT_JWT_EXPIRE

  if (/^\d+$/.test(trimmed)) return Number(trimmed)
  if (/^\d+\s*(ms|s|m|h|d|w|y)$/i.test(trimmed))
    return trimmed.replace(/\s+/g, '')

  console.warn(
    `Invalid JWT_EXPIRE value "${trimmed}". Falling back to ${DEFAULT_JWT_EXPIRE}.`,
  )
  return DEFAULT_JWT_EXPIRE
}

const signAuthToken = (userId, sessionId) => {
  const payload = { id: userId }
  if (sessionId) payload.sessionId = sessionId
  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: getJwtExpire(),
  })
}

const generateOtp = () => {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

const hashOtp = (otp) => {
  return crypto.createHash('sha256').update(otp).digest('hex')
}

const getOtpExpiry = () => {
  return new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000)
}

const normalizeString = (value) => {
  return typeof value === 'string' ? value.trim() : ''
}

const normalizeEmail = (value) => {
  return normalizeString(value).toLowerCase()
}

const isValidEmail = (value) => {
  const emailRegex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/
  return emailRegex.test(value)
}

const isGmailAddress = (value) => {
  return value.endsWith('@gmail.com') || value.endsWith('@googlemail.com')
}

const normalizeRoleName = (roleName) =>
  roleName === 'superadmin' ? 'admin' : roleName

const shouldReturnDebugOtp = (error) => {
  if (!isDev) return false
  const message = String(error?.message || '').toLowerCase()
  if (message.includes('email service not configured')) return true
  return allowDebugOtp
}

const logOtpEmailError = (context, error) => {
  const safe = {
    message: error?.message,
    code: error?.code,
    responseCode: error?.responseCode,
    command: error?.command,
  }
  console.error(`OTP email error (${context}):`, safe)
}

// Helper to build safe user response object
const buildUserResponse = (user, roleDoc, extra = {}) => ({
  id: user._id,
  firstName: user.firstName,
  lastName: user.lastName,
  email: user.email,
  phone: user.phone || null,
  profilePicture: user.profilePicture || null,
  role: normalizeRoleName(roleDoc.name),
  roleId: roleDoc._id,
  isEmailVerified: user.isEmailVerified,
  isActive: user.isActive,
  status: user.status || 'active',
  assignedSubject: user.assignedSubject || null,
  assignedSubjects: getTeacherSubjects(user),
  hasLocalPassword: user.hasLocalPassword !== false,
  needsPasswordSetup: user.hasLocalPassword === false,
  currentStreak: user.currentStreak || 0,
  badges: user.badges || [],
  lastPracticeDate: user.lastPracticeDate || null,
  ...extra,
})

// ==================== REGISTER ====================
exports.register = async (req, res) => {
  try {
    const firstName = normalizeString(req.body.firstName)
    const lastName = normalizeString(req.body.lastName)
    const email = normalizeEmail(req.body.email)
    const password = req.body.password
    const roleInput = normalizeString(req.body.role || 'student').toLowerCase()
    const roleName = roleInput === 'teacher' ? 'teacher' : roleInput === 'admin' ? 'admin' : 'student'
    const assignedSubjects = normalizeSubjects(req.body.subjectIds, req.body.assignedSubjects, req.body.subjectId, req.body.assignedSubject)
    const assignedSubject = assignedSubjects[0] || ''

    if (!firstName || !email || !password) {
      return res.status(400).json({ error: 'Please provide first name, email, and password' })
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Please provide a valid email' })
    }

    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' })
    }

    if (roleName === 'admin') {
      return res.status(403).json({ error: 'Admin accounts cannot be created from public registration.' })
    }

    if (roleName === 'teacher' && !assignedSubjects.length) {
      return res.status(400).json({ error: 'Teacher registration requires at least one subject' })
    }

    const existing = await User.findOne({ email }).select('_id')
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists' })
    }

    const roleDoc = await getCachedRoleByName(roleName)
    if (!roleDoc) {
      return res.status(500).json({ error: `${roleName} role is not configured` })
    }

    const user = await User.create({
      firstName,
      lastName,
      email,
      password,
      hasLocalPassword: true,
      role: roleDoc._id,
      isEmailVerified: true,
      isActive: true,
      status: roleName === 'teacher' ? 'pending' : 'active',
      assignedSubject: roleName === 'teacher' ? assignedSubject : null,
      assignedSubjects: roleName === 'teacher' ? assignedSubjects : [],
    })

    if (roleName === 'teacher') {
      logActivity({
        req,
        user: { ...user.toObject(), role: roleDoc },
        category: 'auth',
        action: 'register',
        path: '/register',
        details: `Teacher registered (pending approval): ${email}`,
      })
      return res.status(201).json({
        success: true,
        message: 'Your teacher account is pending admin approval.',
        user: buildUserResponse(user, roleDoc),
      })
    }

    const sessionId = crypto.randomUUID()
    await User.findByIdAndUpdate(user._id, { activeSessionId: sessionId })
    invalidateAuthUserCache(user._id)
    const token = signAuthToken(user._id, sessionId)

    logActivity({
      req,
      user: { ...user.toObject(), role: roleDoc },
      category: 'auth',
      action: 'register',
      path: '/register',
      details: `${roleName} registered: ${email}`,
    })

    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      token,
      user: buildUserResponse(user, roleDoc),
    })
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

// ==================== LOGIN ====================
exports.login = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email)
    const password = req.body.password

    if (!email || !password) {
      return res
        .status(400)
        .json({ error: 'Please provide email and password' })
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Please provide a valid email' })
    }

    const user = await User.findOne({ email })
      .select(
        '+password role isActive isEmailVerified firstName lastName email phone profilePicture hasLocalPassword status assignedSubject assignedSubjects currentStreak badges lastPracticeDate',
      )
      .lean()
    if (!user) {
      return res.status(400).json({ error: 'Invalid credentials' })
    }

    if (user.hasLocalPassword === false) {
      return res.status(403).json({
        error:
          'This account uses Google sign-in. Please click "Continue with Google" to log in.',
      })
    }

    const [isPasswordValid, roleDoc] = await Promise.all([
      bcrypt.compare(password, user.password || ''),
      getCachedRoleById(user.role),
    ])
    if (!isPasswordValid) {
      return res.status(400).json({ error: 'Invalid credentials' })
    }

    if (user.isActive === false) {
      return res.status(403).json({ error: 'Account is deactivated' })
    }

    if (!roleDoc) {
      return res.status(500).json({
        error:
          'Your account role is not configured. Please contact the administrator.',
      })
    }

    // Single-device enforcement for students
    let sessionId = null
    const roleName = normalizeRoleName(roleDoc.name)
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
    if (roleName === 'student') {
      sessionId = crypto.randomUUID()
      await User.updateOne({ _id: user._id }, { $set: { activeSessionId: sessionId } })
      invalidateAuthUserCache(user._id)
    }

    const token = signAuthToken(user._id, sessionId)

    logActivity({
      req,
      user: { ...user, role: roleDoc },
      category: 'auth',
      action: 'login',
      path: '/login',
      details: `${roleName} signed in: ${user.email}`,
    })

    res.status(200).json({
      success: true,
      message: 'Logged in successfully',
      token,
      user: buildUserResponse(user, roleDoc),
    })
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

// ==================== GET PROFILE ====================
exports.getProfile = async (req, res) => {
  try {
    const user = req.user
    if (!user) {
      return res.status(404).json({ error: 'User not found' })
    }
    res.status(200).json({
      success: true,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: normalizeRoleName(user.role?.name || null),
        roleId: user.role?._id || null,
        phone: user.phone,
        profilePicture: user.profilePicture,
        isEmailVerified: user.isEmailVerified,
        isActive: user.isActive,
        hasLocalPassword: user.hasLocalPassword !== false,
        needsPasswordSetup: user.hasLocalPassword === false,
        status: user.status || 'active',
        assignedSubject: user.assignedSubject || null,
        assignedSubjects: getTeacherSubjects(user),
        currentStreak: user.currentStreak || 0,
        badges: user.badges || [],
        lastPracticeDate: user.lastPracticeDate || null,
      },
    })
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

// ==================== UPDATE PROFILE ====================
exports.updateProfile = async (req, res) => {
  try {
    const { firstName, lastName, phone, profilePicture } = req.body

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { firstName, lastName, phone, profilePicture },
      { new: true, runValidators: true },
    ).populate('role')
    invalidateAuthUserCache(req.user.id)

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: normalizeRoleName(user.role?.name || null),
        roleId: user.role?._id || null,
        phone: user.phone,
        profilePicture: user.profilePicture,
        isEmailVerified: user.isEmailVerified,
        isActive: user.isActive,
        hasLocalPassword: user.hasLocalPassword !== false,
        needsPasswordSetup: user.hasLocalPassword === false,
        status: user.status || 'active',
        assignedSubject: user.assignedSubject || null,
        assignedSubjects: getTeacherSubjects(user),
      },
    })
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

// ==================== VERIFY EMAIL OTP (disabled) ====================
exports.verifyEmail = async (req, res) => {
  return res.status(410).json({ error: otpDisabledMessage })
}

// ==================== RESEND OTP (disabled) ====================
exports.resendOtp = async (req, res) => {
  return res.status(410).json({ error: otpDisabledMessage })
}

// ==================== FORGOT PASSWORD (disabled) ====================
exports.forgotPassword = async (req, res) => {
  return res.status(410).json({
    error:
      'Password reset via email OTP is disabled. Please use Google sign-in and set a new password from your profile.',
  })
}

// ==================== RESET PASSWORD (disabled) ====================
exports.resetPassword = async (req, res) => {
  return res.status(410).json({
    error:
      'Password reset via email OTP is disabled. Please use Google sign-in and set a new password from your profile.',
  })
}

// ==================== GOOGLE LOGIN ====================
// Handles both signup and signin modes.
// - New user  → creates account with hasLocalPassword:false → needsPasswordSetup:true
// - Existing user → just logs in (no duplicate account created)
exports.googleLogin = async (req, res) => {
  try {
    const credential = normalizeString(req.body.credential)
    const accessToken = normalizeString(req.body.accessToken)

    if (!credential && !accessToken) {
      return res.status(400).json({ error: 'Missing Google credential' })
    }

    if (!googleClientIds.length || !googleClient) {
      return res
        .status(500)
        .json({ error: 'Google login is not configured on the server.' })
    }

    let payload
    try {
      if (credential) {
        const ticket = await googleClient.verifyIdToken({
          idToken: credential,
          audience: googleClientIds,
        })
        payload = ticket.getPayload()
      } else {
        const tokenInfoRes = await fetchWithTimeout(
          `https://www.googleapis.com/oauth2/v3/tokeninfo?access_token=${encodeURIComponent(accessToken)}`,
        )
        if (!tokenInfoRes.ok) {
          throw new Error('Google access token rejected')
        }
        const tokenInfo = await tokenInfoRes.json()
        const tokenAudience = String(tokenInfo?.aud || tokenInfo?.azp || '').trim()
        if (!tokenAudience || !googleClientIds.includes(tokenAudience)) {
          throw new Error('Google access token audience mismatch')
        }
        const userInfoRes = await fetchWithTimeout('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${accessToken}` },
        })
        if (!userInfoRes.ok) {
          throw new Error('Failed to load Google user profile')
        }
        payload = await userInfoRes.json()
      }
    } catch (verifyError) {
      console.error('Google token verification failed:', verifyError.message)
      return res
        .status(401)
        .json({ error: 'Invalid Google credential. Please try again.' })
    }

    const email = normalizeEmail(payload?.email)

    if (!email || !isValidEmail(email)) {
      return res
        .status(400)
        .json({ error: 'Google account email is invalid or missing.' })
    }

    if (!payload?.email_verified) {
      return res
        .status(400)
        .json({ error: 'Google account email is not verified.' })
    }

    // Find existing user — single query, no duplicate creation
    let existingUser = await User.findOne({ email }).select(
      'role isActive isEmailVerified firstName lastName email phone profilePicture hasLocalPassword status assignedSubject assignedSubjects',
    )

    const isNewUser = !existingUser
    const isDesignatedAdmin = ALLOWLISTED_ADMIN_GOOGLE_EMAILS.has(email)

    if (isNewUser) {
      const targetRole = isDesignatedAdmin
        ? (await getCachedRoleByName('admin')) || (await getCachedRoleByName('superadmin'))
        : await getCachedRoleByName('student')
      if (!targetRole) {
        return res
          .status(500)
          .json({ error: `${isDesignatedAdmin ? 'Admin' : 'Student'} role not configured in the system.` })
      }

      const firstName = normalizeString(payload?.given_name) || (isDesignatedAdmin ? 'Admin' : 'Student')
      const lastName = normalizeString(payload?.family_name) || ''

      // Random placeholder password — user will set a real one via /set-password
      const randomPassword = crypto.randomBytes(32).toString('hex')

      existingUser = await User.create({
        firstName,
        lastName,
        email,
        password: randomPassword,
        hasLocalPassword: false,
        role: targetRole._id,
        isEmailVerified: true,
        isActive: true,
        status: 'active',
        profilePicture: normalizeString(payload?.picture) || null,
      })
    } else if (isDesignatedAdmin) {
      const existingRoleDoc = await getCachedRoleById(existingUser.role)
      const existingRoleName = normalizeRoleName(existingRoleDoc?.name)
      if (existingRoleName !== 'admin') {
        const adminRole = (await getCachedRoleByName('admin')) || (await getCachedRoleByName('superadmin'))
        if (adminRole) {
          existingUser.role = adminRole._id
          existingUser.isActive = true
          existingUser.status = 'active'
          await User.findByIdAndUpdate(existingUser._id, {
            role: adminRole._id,
            isActive: true,
            status: 'active',
          })
          invalidateAuthUserCache(existingUser._id)
        }
      }
    }

    if (existingUser.isActive === false) {
      return res.status(403).json({
        error: 'Your account has been deactivated. Please contact support.',
      })
    }

    const roleDoc = await getCachedRoleById(existingUser.role)
    if (!roleDoc) {
      return res.status(500).json({
        error:
          'Your account role is not configured. Please contact the administrator.',
      })
    }

    // Single-device enforcement for students
    let sessionId = null
    const roleName = normalizeRoleName(roleDoc.name)
    if (roleName === 'student') {
      sessionId = crypto.randomUUID()
      await User.findByIdAndUpdate(existingUser._id, {
        activeSessionId: sessionId,
      })
      invalidateAuthUserCache(existingUser._id)
    }

    const token = signAuthToken(existingUser._id, sessionId)

    logActivity({
      req,
      user: { ...existingUser, role: roleDoc },
      category: 'auth',
      action: isNewUser ? 'register' : 'login',
      path: isNewUser ? '/register' : '/login',
      details: `${roleName} ${isNewUser ? 'registered' : 'signed in'} via Google: ${email}`,
    })

    res.status(200).json({
      success: true,
      message: isNewUser
        ? 'Account created. Please set a password.'
        : 'Logged in successfully.',
      token,
      user: buildUserResponse(existingUser, roleDoc, { isNewUser }),
    })
  } catch (error) {
    console.error('googleLogin error:', error)
    res.status(500).json({ error: error.message || 'Google login failed' })
  }
}

// ==================== SET PASSWORD (AFTER GOOGLE SIGN-IN) ====================
exports.setPassword = async (req, res) => {
  try {
    const newPassword = req.body.password
    if (
      !newPassword ||
      typeof newPassword !== 'string' ||
      newPassword.length < 6
    ) {
      return res
        .status(400)
        .json({ error: 'Password must be at least 6 characters' })
    }

    const user = await User.findById(req.user.id).select(
      '+password role isActive isEmailVerified firstName lastName email phone profilePicture hasLocalPassword status assignedSubject assignedSubjects',
    )
    if (!user) return res.status(404).json({ error: 'User not found' })
    if (user.isActive === false)
      return res.status(403).json({ error: 'Account is deactivated' })

    user.password = newPassword
    user.hasLocalPassword = true
    user.isEmailVerified = true
    await user.save()

    const roleDoc = await getCachedRoleById(user.role)
    if (!roleDoc) {
      return res.status(500).json({
        error:
          'Your account role is not configured. Please contact the administrator.',
      })
    }

    // Single-device enforcement for students
    let sessionId = null
    const roleName = normalizeRoleName(roleDoc.name)
    if (roleName === 'student') {
      sessionId = crypto.randomUUID()
      await User.findByIdAndUpdate(user._id, { activeSessionId: sessionId })
      invalidateAuthUserCache(user._id)
    }

    const token = signAuthToken(user._id, sessionId)

    logActivity({
      req,
      user: { ...user, role: roleDoc },
      category: 'auth',
      action: 'login',
      path: '/login',
      details: `${roleName} signed in: ${user.email}`,
    })

    res.status(200).json({
      success: true,
      message:
        'Password set successfully. You can now log in with email and password.',
      token,
      user: buildUserResponse(user, roleDoc),
    })
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to set password' })
  }
}


