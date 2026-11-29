import { api } from '../api'

export class AuthError extends Error {
  constructor(kind, message) {
    super(message)
    this.kind = kind // 'credentials' | 'server' | 'network'
  }
}

// fetch() throws a TypeError when the server can't be reached at all.
function toAuthError(err, fallback) {
  if (err instanceof TypeError) {
    return new AuthError(
      'network',
      "Can't reach the server. Check your connection and try again.",
    )
  }
  return new AuthError('server', fallback)
}

// Local time as "2026-11-29T14:34:12", the format the backend's loginTime expects.
function localIsoNow() {
  return new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 19)
}

// Works with the existing CRUD endpoints (GET /students, /teachers, /admins).
// role: 'student' | 'teacher' | 'admin'
export async function login({ email, password, role }) {
  let users
  try {
    users = await api.list(`${role}s`)
  } catch (err) {
    throw toAuthError(err, 'Something went wrong on our end. Try again in a moment.')
  }

  const wanted = email.trim().toLowerCase()
  const found = users.find(
    (u) => u.email?.toLowerCase() === wanted && u.password === password,
  )
  if (!found) {
    throw new AuthError('credentials', 'Email or password is incorrect.')
  }

  // Record the login for the analytics (students only, like the login_activity table).
  if (role === 'student') {
    try {
      await api.create('login-activities', {
        student: { id: found.id },
        loginTime: localIsoNow(),
      })
    } catch (err) {
      throw toAuthError(err, 'Something went wrong on our end. Try again in a moment.')
    }
  }

  return { id: found.id, fullName: found.fullName, email: found.email, role }
}

// Uses the existing CRUD endpoints: POST /students or POST /teachers
export async function register({ fullName, email, password, role }) {
  const resource = role === 'teacher' ? 'teachers' : 'students'
  try {
    return await api.create(resource, { fullName, email, password })
  } catch (err) {
    throw toAuthError(err, 'We couldn’t create your account. Try again in a moment.')
  }
}