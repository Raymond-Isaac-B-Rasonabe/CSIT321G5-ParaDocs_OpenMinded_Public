import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { useAuth } from '../auth'
import BrandPanel from '../components/auth/BrandPanel'
import RoleTabs from '../components/auth/RoleTabs'
import TextField from '../components/ui/TextField'
import Checkbox from '../components/ui/Checkbox'
import Button from '../components/ui/Button'
import { register } from '../services/authService'

const POINTS = [
  'See every quiz and exam score',
  'Know which topics need work',
  'Never miss an announcement',
]

function validate({ fullName, email, password, confirm, agreed }) {
  const errors = {}
  if (!fullName.trim()) errors.fullName = 'Enter your full name.'
  if (!/^\S+@\S+\.\S+$/.test(email.trim()))
    errors.email = 'Enter a valid email address.'
  if (password.length < 8) errors.password = 'Use at least 8 characters.'
  if (confirm !== password) errors.confirm = 'Passwords don’t match.'
  if (!agreed) errors.agreed = 'Check the box to continue.'
  return errors
}

export default function Signup() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [role, setRole] = useState('student')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [loading, setLoading] = useState(false)

  if (user) return <Navigate to="/" replace />

  async function handleSubmit(e) {
    e.preventDefault()
    setFormError('')

    const found = validate({ fullName, email, password, confirm, agreed })
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setLoading(true)
    try {
      await register({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        role,
      })
      navigate('/login', {
        replace: true,
        state: { notice: 'Account created. Log in to continue.' },
      })
    } catch (err) {
      setFormError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="grid min-h-screen grid-cols-1 font-sans md:grid-cols-[46fr_54fr]">
      <BrandPanel
        headline="Create your account in under a minute."
        points={POINTS}
        activeDot={1}
      />

      <section className="flex items-center justify-center bg-cream px-6 py-10 md:px-12">
        <div className="w-full max-w-[420px]">
          <h2 className="text-[28px] leading-tight font-bold text-navy">
            Create account
          </h2>
          <p className="mt-0.5 text-xs text-iris">I am signing up as a</p>

          <div className="mt-3">
            <RoleTabs value={role} onChange={setRole} label="Sign up as" />
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-6">
            <TextField
              label="Full name"
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              error={errors.fullName}
            />
            <TextField
              className="mt-4"
              label="School email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={errors.email}
            />

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextField
                label="Password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={errors.password}
              />
              <TextField
                label="Confirm password"
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                error={errors.confirm}
              />
            </div>

            <Checkbox
              className="mt-5"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              error={errors.agreed}
            >
              I agree that OpenMinded may record my scores and login activity,
              in line with the Data Privacy Act.
            </Checkbox>

            <p
              role="alert"
              className={`mt-3 text-center text-sm text-red-700 ${
                formError ? '' : 'sr-only'
              }`}
            >
              {formError}
            </p>

            <Button type="submit" loading={loading} className="mt-3">
              {loading ? 'Creating account…' : 'Create account'}
            </Button>
          </form>

          <p className="mt-3 text-center text-sm">
            Already have an account?{' '}
            <Link to="/login" className="text-link underline">
              Log in
            </Link>
          </p>
        </div>
      </section>
    </main>
  )
}