import { useEffect, useState } from 'react';
import { api } from '../../api';
import { useAuth } from '../../auth';

const EMPTY_PROFILE = {
  fullName: '',
  email: '',
  employeeNumber: '',
  department: '',
};

function getErrorMessage(error, fallback) {
  return error instanceof Error ? error.message : fallback;
}

export default function TeacherProfile() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [sections, setSections] = useState([]);
  const [studentCount, setStudentCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [retryVersion, setRetryVersion] = useState(0);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(EMPTY_PROFILE);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      setLoading(true);
      setError('');
      setPreviewMode(false);
      try {
        const [teacher, allSections, enrollments] = await Promise.all([
          api.get('teachers', user.id),
          api.list('sections'),
          api.list('enrollments'),
        ]);
        if (!active) return;

        const teacherSections = allSections.filter(
          (section) => String(section.teacher?.id) === String(user.id),
        );
        const sectionIds = new Set(teacherSections.map((section) => String(section.id)));
        const studentIds = new Set(
          enrollments
            .filter((enrollment) => sectionIds.has(String(enrollment.section?.id)))
            .map((enrollment) => enrollment.student?.id)
            .filter((id) => id !== undefined && id !== null)
            .map(String),
        );
        const details = {
          fullName: teacher.fullName || '',
          email: teacher.email || '',
          employeeNumber: teacher.employeeNumber || '',
          department: teacher.department || '',
        };

        setProfile(teacher);
        setForm(details);
        setSections(teacherSections);
        setStudentCount(studentIds.size);
      } catch (loadError) {
        if (active) {
          console.warn('Teacher profile API unavailable; using preview data.', loadError);
          const sampleProfile = {
            id: user.id,
            fullName: user.fullName || 'Maria Santos',
            email: user.email || 'maria.santos@cit.edu',
            employeeNumber: 'T-2019-045',
            department: 'Computer Science',
          };
          setProfile(sampleProfile);
          setForm({
            fullName: sampleProfile.fullName,
            email: sampleProfile.email,
            employeeNumber: sampleProfile.employeeNumber,
            department: sampleProfile.department,
          });
          setSections([
            { id: 'preview-g5', courseCode: 'CSIT321', sectionName: 'G5' },
            { id: 'preview-g6', courseCode: 'CSIT321', sectionName: 'G6' },
          ]);
          setStudentCount(42);
          setPreviewMode(true);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadProfile();
    return () => {
      active = false;
    };
  }, [user.email, user.fullName, user.id, retryVersion]);

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function cancelEdit() {
    setForm({
      fullName: profile?.fullName || '',
      email: profile?.email || '',
      employeeNumber: profile?.employeeNumber || '',
      department: profile?.department || '',
    });
    setEditing(false);
    setError('');
  }

  async function saveProfile(event) {
    event.preventDefault();
    setError('');
    setSaved(false);
    if (previewMode) {
      setError('Connect to the backend to save profile changes.');
      return;
    }
    setSaving(true);
    try {
      const updated = await api.update('teachers', user.id, {
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        employeeNumber: form.employeeNumber.trim(),
        department: form.department.trim(),
      });
      setProfile(updated);
      setPreviewMode(false);
      setForm({
        fullName: updated.fullName || '',
        email: updated.email || '',
        employeeNumber: updated.employeeNumber || '',
        department: updated.department || '',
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
        {error || 'Your teacher profile could not be found.'}
      </div>
    );
  }

  const initials = profile.fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
  const sectionSummary = sections.length
    ? sections.map((section) => `${section.courseCode} · ${section.sectionName}`).join(', ')
    : 'No sections assigned';

  return (
    <div className="mx-auto w-full max-w-5xl">
      <header className="mb-5">
        <h1 className="text-2xl font-bold tracking-tight text-navy sm:text-3xl">My profile</h1>
        <p className="mt-1 text-sm text-iris">
          {sections[0]
            ? `${sections[0].courseCode} · Section ${sections[0].sectionName}`
            : 'Teacher account'}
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
      {previewMode && (
        <div
          role="status"
          className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950"
        >
          <span>Preview mode: sample profile details are shown because the backend is unavailable.</span>
          <button
            type="button"
            onClick={() => setRetryVersion((current) => current + 1)}
            className="rounded-lg border border-amber-400 px-3 py-1.5 font-semibold hover:bg-amber-100"
          >
            Retry connection
          </button>
        </div>
      )}

      <section className="mb-3 flex flex-col gap-4 rounded-2xl bg-lavender p-4 sm:flex-row sm:items-center sm:p-5">
        <div
          aria-hidden="true"
          className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-iris text-xl font-bold text-white"
        >
          {initials || 'T'}
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-bold text-navy">{profile.fullName}</h2>
          <span className="mt-1 inline-flex rounded-full bg-iris/20 px-2.5 py-0.5 text-xs font-medium text-navy">
            Teacher
          </span>
          <p className="mt-1 text-sm text-iris-dark">{profile.email}</p>
        </div>
        {!editing && (
          <button
            type="button"
            onClick={() => {
              setSaved(false);
              setEditing(true);
            }}
            className="shrink-0 rounded-xl bg-iris px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-iris-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-iris"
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
              ['employeeNumber', 'Employee number', 'text'],
              ['department', 'Department', 'text'],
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
          <h2 id="profile-details-heading" className="border-b border-lavender pb-2 font-semibold text-navy">
            Details
          </h2>
          <dl className="divide-y divide-lavender/70">
            {[
              ['Full name', profile.fullName],
              ['Email', profile.email],
              ['Employee number', profile.employeeNumber || 'Not provided'],
              ['Department', profile.department || 'Not provided'],
              ['Sections handled', sectionSummary],
              ['Students', String(studentCount)],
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
        Student scores and login activity are recorded in line with the Data Privacy Act.
      </p>
    </div>
  );
}
