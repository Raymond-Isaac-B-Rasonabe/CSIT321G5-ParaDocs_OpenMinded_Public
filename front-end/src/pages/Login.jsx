import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../auth'
import BrandPanel from '../components/auth/BrandPanel'
import RoleTabs from '../components/auth/RoleTabs'
import PrivacyNote from '../components/auth/PrivacyNote'
import TextField from '../components/ui/TextField'
import Button from '../components/ui/Button'
import { login as loginRequest } from '../services/authService'

export default function Login() {
  const { user, login: saveUser } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const notice = location.state?.notice

  const [role, setRole] = useState('student')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const isAdmin = role === 'admin'

  if (user) return <Navigate to="/" replace />

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (!email.trim() || !password) {
      setError('Enter your email and password.')
      return
    }

    setLoading(true)
    try {
      const found = await loginRequest({ email: email.trim(), password, role })
      // The backend records student logins itself, so nothing else to send here.
      saveUser({ id: found.id, fullName: found.fullName, role: found.role })
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="grid min-h-screen grid-cols-1 font-sans md:grid-cols-[46fr_54fr]">
      <BrandPanel />

      <section className="flex items-center justify-center bg-cream px-6 py-10 md:px-12">
        <div className="w-full max-w-[400px]">
          <h2 className="text-[28px] leading-tight font-bold text-black">
            Welcome back
          </h2>
          <p className="mt-0.5 text-sm text-black">Log in to continue</p>

          {notice && (
            <p
              role="status"
              className="mt-4 rounded-md bg-mist px-3 py-2 text-sm text-navy"
            >
              {notice}
            </p>
          )}

          <div className="mt-8">
            {isAdmin ? (
              <p className="rounded-lg bg-mist py-2.5 text-center text-sm font-semibold text-iris-dark">
                Administrator
              </p>
            ) : (
              <RoleTabs value={role} onChange={setRole} />
            )}
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-7">
            <TextField
              label="Email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <TextField
              className="mt-5"
              label="Password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            <p className="mt-5 text-center text-sm">
              {/* Placeholder: there is no forgot-password page yet. */}
              <a
                href="#"
                onClick={(e) => e.preventDefault()}
                className="text-link underline"
              >
                Forgot password?
              </a>
            </p>

            <p
              role="alert"
              className={`mt-3 text-center text-sm text-red-700 ${error ? '' : 'sr-only'}`}
            >
              {error}
            </p>

            <Button type="submit" loading={loading} className="mt-3">
              {loading ? 'Logging in…' : 'Log In'}
            </Button>
          </form>

          <p className="mt-3 text-center text-sm">
            No account?{' '}
            <Link to="/signup" className="text-link underline">
              Click here to sign up
            </Link>
          </p>

          <div className="mt-6">
            <PrivacyNote />
          </div>
                         
          <p className="mt-2 text-center text-xs text-muted">
            <button
              type="button"
              onClick={() => setRole(isAdmin ? 'student' : 'admin')}
              className="underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-iris"
            >
              {isAdmin ? 'Back to student and teacher login' : 'Administrator? Log in here'}
            </button>
          </p>
        </div>
      </section>
    </main>
  )
}