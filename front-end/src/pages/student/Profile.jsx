import { useEffect, useState } from 'react';
import { api } from '../../api';
import { useAuth } from '../../auth';

function getErrorMessage(error, fallback) {
  return error instanceof Error ? error.message : fallback;
}

export default function StudentProfile() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [section, setSection] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ fullName: '', email: '', studentNumber: '' });

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      setLoading(true);
      setError('');
      try {
        const [student, enrollments, sections] = await Promise.all([
          api.get('students', user.id),
          api.list('enrollments'),
          api.list('sections'),
        ]);
        if (!active) return;

        const sectionIds = new Set(
          enrollments
            .filter((enrollment) => String(enrollment.student?.id) === String(user.id))
            .map((enrollment) => String(enrollment.section?.id))
            .filter(Boolean),
        );
        const studentSection =
          sections.find((item) => sectionIds.has(String(item.id))) || null;

        setProfile(student);
        setSection(studentSection);
        setForm({
          fullName: student.fullName || '',
          email: student.email || '',
          studentNumber: student.studentNumber || '',
        });
      } catch (loadError) {
        if (active) {
          setError(getErrorMessage(loadError, 'Could not load your profile.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadProfile();
    return () => {
      active = false;
    };
  }, [user.id]);

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function cancelEdit() {
    setForm({
      fullName: profile?.fullName || '',
      email: profile?.email || '',
      studentNumber: profile?.studentNumber || '',
    });
    setEditing(false);
    setError('');
  }

  async function saveProfile(event) {
    event.preventDefault();
    setError('');
    setSaved(false);
    setSaving(true);
    try {
      const updated = await api.update('students', user.id, {
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        studentNumber: form.studentNumber.trim(),
      });
      setProfile(updated);
      setForm({
        fullName: updated.fullName || '',
        email: updated.email || '',
        studentNumber: updated.studentNumber || '',
      });
      setEditing(false);
      setSaved(true);
    } catch (saveError) {
      setError(getErrorMessage(saveError, 'Could not save your profile.'));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p role="status" className="text-sm text-slate-600">Loading your profile…</p>;
  }

  if (!profile) {
    return (
      <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
        {error || 'Your student profile could not be found.'}
      </div>
    );
  }

  const initials = profile.fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
  const teacherName = section?.teacher?.fullName || 'Not assigned';

  return (
    <div className="mx-auto w-full max-w-5xl">
      <header className="mb-5">
        <h1 className="text-2xl font-bold tracking-tight text-navy sm:text-3xl">My profile</h1>
        <p className="mt-1 text-sm text-iris">
          {section
            ? `${section.courseCode} · Section ${section.sectionName}`
            : 'Student account'}
        </p>
      </header>

      {error && (
        <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </p>
      )}
      {saved && (
        <p role="status" className="mb-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Profile updated.
        </p>
      )}

      <section className="mb-3 flex flex-col gap-4 rounded-xl bg-wash p-4 sm:flex-row sm:items-center sm:p-5">
        <div
          aria-hidden="true"
          className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-lavender text-xl font-bold text-navy"
        >
          {initials || 'S'}
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-semibold text-navy">{profile.fullName}</h2>
          <span className="mt-1 inline-flex rounded-full bg-lavender px-2.5 py-0.5 text-xs font-medium text-navy">
            Student
          </span>
          <p className="mt-1 text-sm text-iris">{profile.email}</p>
        </div>
        {!editing && (
          <button
            type="button"
            onClick={() => {
              setSaved(false);
              setEditing(true);
            }}
            className="shrink-0 rounded-xl bg-lavender px-5 py-2.5 text-sm font-semibold text-navy transition hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-iris"
          >
            Edit profile
          </button>
        )}
      </section>

      {editing ? (
        <form onSubmit={saveProfile} className="rounded-2xl border border-lavender p-4 sm:p-5">
          <h2 className="font-semibold text-navy">Edit profile details</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {[
              ['fullName', 'Full name', 'text'],
              ['email', 'Email', 'email'],
              ['studentNumber', 'Student number', 'text'],
            ].map(([name, label, type]) => (
              <div key={name}>
                <label htmlFor={`profile-${name}`} className="mb-1.5 block text-sm font-medium text-navy">
                  {label}
                </label>
                <input
                  id={`profile-${name}`}
                  name={name}
                  type={type}
                  value={form[name]}
                  onChange={updateField}
                  required={name === 'fullName' || name === 'email'}
                  className="w-full rounded-lg border border-lavender bg-white px-3 py-2 text-sm text-navy outline-none focus:border-iris focus:ring-2 focus:ring-iris/20"
                />
              </div>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-iris px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-iris-dark disabled:cursor-wait disabled:opacity-60"
            >
              {saving ? 'Saving…' : 'Save changes'}
            </button>
            <button
              type="button"
              onClick={cancelEdit}
              disabled={saving}
              className="rounded-xl border border-lavender px-5 py-2.5 text-sm font-semibold text-navy hover:bg-wash disabled:opacity-60"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <section aria-labelledby="profile-details-heading" className="rounded-2xl border border-lavender p-4 sm:p-5">
          <h2 id="profile-details-heading" className="border-b border-lavender/70 pb-2 font-semibold text-navy">
            Details
          </h2>
          <dl className="divide-y divide-lavender/50">
            {[
              ['Full name', profile.fullName],
              ['Email', profile.email],
              ['Student number', profile.studentNumber || 'Not provided'],
              ['Course', section?.courseCode || 'No course assigned'],
              ['Section', section?.sectionName || 'No section assigned'],
              ['Teacher', teacherName],
            ].map(([label, value]) => (
              <div key={label} className="grid gap-1 py-2.5 sm:grid-cols-[minmax(150px,0.25fr)_1fr] sm:gap-4">
                <dt className="text-sm text-muted">{label}</dt>
                <dd className="break-words text-sm font-semibold text-navy">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <p className="mt-3 text-xs leading-5 text-muted">
        Your scores and login activity are recorded in line with the Data Privacy Act.
      </p>
    </div>
  );
}
