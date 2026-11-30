import { useEffect, useState } from 'react';
import { api } from '../../api';
import { useAuth } from '../../auth';
import { formatShort } from '../../lib/student';
import { createTeacherAnnouncementsDemoData } from '../../lib/teacherDemoData';

function localIsoNow() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 19);
}

export default function TeacherAnnouncements() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [version, setVersion] = useState(0);
  const [sectionId, setSectionId] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    let ignore = false;
    Promise.all([api.list('sections'), api.list('announcements')])
      .then((result) => {
        if (ignore) return;
        const hasTeacherSection = result[0].some(
          (section) => String(section.teacher?.id) === String(user.id),
        );
        if (!hasTeacherSection) {
          setData(createTeacherAnnouncementsDemoData(user.id));
          setPreviewMode(true);
          return;
        }
        setData(result);
        setPreviewMode(false);
      })
      .catch((e) => {
        if (ignore) return;
        console.warn('Announcements API unavailable; using preview data.', e);
        setData(createTeacherAnnouncementsDemoData(user.id));
        setPreviewMode(true);
      });
    return () => {
      ignore = true;
    };
  }, [user.id, version]);

  if (!data) return <p className="text-sm text-slate-600">Loading announcements…</p>;

  const [sections, announcements] = data;
  const teacherSections = sections.filter(
    (section) => String(section.teacher?.id) === String(user.id),
  );
  const section =
    teacherSections.find((item) => String(item.id) === sectionId) ??
    teacherSections[0] ??
    null;
  const sectionAnnouncements = section
    ? announcements
        .filter((announcement) => String(announcement.section?.id) === String(section.id))
        .sort((a, b) => (b.postedAt ?? '').localeCompare(a.postedAt ?? ''))
    : [];

  const postAnnouncement = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    if (!section) return;

    const announcement = {
      title: title.trim(),
      body: body.trim(),
      section: { id: section.id },
      teacher: { id: user.id },
      postedAt: localIsoNow(),
    };
    if (!announcement.title || !announcement.body) {
      setError('Enter both a title and message.');
      return;
    }

    if (previewMode) {
      setData(([currentSections, currentAnnouncements]) => [
        currentSections,
        [
          {
            ...announcement,
            id: `preview-announcement-${currentAnnouncements.length + 1}`,
          },
          ...currentAnnouncements,
        ],
      ]);
      setTitle('');
      setBody('');
      setMessage('Added to this preview only; the announcement was not posted.');
      return;
    }

    setPosting(true);
    try {
      const created = await api.create('announcements', announcement);
      setData(([currentSections, currentAnnouncements]) => [
        currentSections,
        [
          {
            ...created,
            section: created.section ?? announcement.section,
            teacher: created.teacher ?? announcement.teacher,
          },
          ...currentAnnouncements,
        ],
      ]);
      setTitle('');
      setBody('');
      setMessage('Announcement posted.');
    } catch (e) {
      setError(`Could not post announcement: ${e.message}`);
    } finally {
      setPosting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl">
      <header className="mb-5">
        <h1 className="text-3xl font-bold tracking-tight text-navy">Announcements</h1>
        {section ? (
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <p className="text-sm font-medium text-iris">
              {section.courseCode} · Section {section.sectionName}
            </p>
            {teacherSections.length > 1 && (
              <>
                <label className="sr-only" htmlFor="announcements-section">
                  Select class section
                </label>
                <select
                  id="announcements-section"
                  value={section.id}
                  onChange={(event) => setSectionId(event.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 outline-none focus:border-iris focus:ring-2 focus:ring-iris/20"
                >
                  {teacherSections.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.courseCode} · {item.sectionName} ({item.term})
                    </option>
                  ))}
                </select>
              </>
            )}
          </div>
        ) : (
          <p className="mt-1 text-sm text-slate-500">
            There are no classes assigned to your account yet.
          </p>
        )}
      </header>

      {previewMode && (
        <div
          role="status"
          className="mb-4 flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between"
        >
          <p>
            Preview mode: sample announcements are shown because no class data is
            available for this account.
          </p>
          <button
            type="button"
            onClick={() => setVersion((current) => current + 1)}
            className="shrink-0 rounded-lg border border-amber-400 px-3 py-1.5 font-semibold hover:bg-amber-100"
          >
            Retry connection
          </button>
        </div>
      )}

      {section && (
        <>
          <form
            onSubmit={postAnnouncement}
            className="rounded-2xl border border-lavender p-4 sm:p-5"
          >
            <h2 className="font-semibold text-navy">New announcement</h2>
            {previewMode && (
              <p className="mt-2 text-xs text-amber-900">
                You can preview adding an announcement, but it will not be posted to students.
              </p>
            )}
            <label
              htmlFor="announcement-title"
              className="mt-3 block text-xs font-medium text-muted"
            >
              Title
            </label>
            <input
              id="announcement-title"
              required
              maxLength={255}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Quiz 5 moved to Friday"
              className="mt-1 w-full rounded-lg border border-lavender px-3 py-2 text-sm text-navy outline-none placeholder:text-muted focus:border-iris focus:ring-2 focus:ring-iris/20"
            />
            <label
              htmlFor="announcement-body"
              className="mt-3 block text-xs font-medium text-muted"
            >
              Message
            </label>
            <textarea
              id="announcement-body"
              required
              rows={2}
              value={body}
              onChange={(event) => setBody(event.target.value)}
              placeholder="Review the Topic 3 notes before then."
              className="mt-1 w-full resize-y rounded-lg border border-lavender px-3 py-2 text-sm text-navy outline-none placeholder:text-muted focus:border-iris focus:ring-2 focus:ring-iris/20"
            />
            {error && (
              <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>
            )}
            <div className="mt-3 flex flex-wrap items-center justify-end gap-3">
              {message && (
                <p role="status" className="mr-auto text-sm text-slate-600">
                  {message}
                </p>
              )}
              <button
                type="submit"
                disabled={posting}
                className="rounded-xl bg-iris px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-iris-dark disabled:cursor-wait disabled:opacity-60"
              >
                {posting ? 'Posting…' : 'Post'}
              </button>
            </div>
          </form>

          <section aria-labelledby="posted-announcements-heading" className="mt-5">
            <h2
              id="posted-announcements-heading"
              className="mb-2 font-semibold text-navy"
            >
              Posted announcements
            </h2>
            <ul className="space-y-3">
              {sectionAnnouncements.map((announcement) => (
                <li
                  key={announcement.id}
                  className="rounded-2xl bg-wash px-4 py-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 className="font-semibold text-navy">{announcement.title}</h3>
                    <time
                      dateTime={announcement.postedAt}
                      className="shrink-0 text-xs text-muted"
                    >
                      {formatShort(announcement.postedAt) || '—'}
                    </time>
                  </div>
                  <p className="mt-1 text-sm text-iris-dark">{announcement.body}</p>
                </li>
              ))}
              {sectionAnnouncements.length === 0 && (
                <li className="rounded-2xl border border-slate-200 p-4 text-sm text-slate-500">
                  No announcements have been posted to this section yet.
                </li>
              )}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
