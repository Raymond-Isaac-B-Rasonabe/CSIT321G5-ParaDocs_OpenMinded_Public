import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth';
import { nowIso } from '../utils';
import FormField from '../components/FormField';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState('student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    try {
      const users = await api.list(`${role}s`); // students / teachers / admins
      const u = users.find((x) => x.email === email && x.password === password);
      if (!u) return setError('Invalid email or password');

      // record the login for the analytics (students only)
      if (role === 'student') {
        await api.create('login-activities', {
          student: { id: u.id },
          loginTime: nowIso(),
        });
      }
      login({ id: u.id, fullName: u.fullName, email: u.email, role });
      navigate('/');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="login">
      <form className="card" onSubmit={submit}>
        <h1>OpenMinded</h1>
        <select value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="student">Student</option>
          <option value="teacher">Teacher</option>
          <option value="admin">Administrator</option>
        </select>
        <FormField placeholder="Email" value={email} onChange={setEmail} />
        <FormField type="password" placeholder="Password" value={password} onChange={setPassword} />
        {error && <p className="error">{error}</p>}
        <button type="submit">Log in</button>
      </form>
    </div>
  );
}