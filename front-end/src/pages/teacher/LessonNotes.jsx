import { useEffect, useState } from 'react';
import { api } from '../../api';
import { useAuth } from '../../auth';
import { fileKind, formatShort, safeUrl } from '../../lib/student';
import { createTeacherLessonNotesDemoData } from '../../lib/teacherDemoData';

export default function TeacherLessonNotes() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [version, setVersion] = useState(0);
  const [sectionId, setSectionId] = useState('');
  const [showUploadForm, setShowUploadForm] = useState(false);
  const [title, setTitle] = useState('');
  const [topic, setTopic] = useState('Topic 1');
  const [file, setFile] = useState(null);
  const [formMessage, setFormMessage] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let ignore = false;
    Promise.all([api.list('sections'), api.list('lesson-notes')])
      .then((result) => {
        if (ignore) return;
        const hasTeacherSection = result[0].some(
          (section) => String(section.teacher?.id) === String(user.id),
        );
        if (!hasTeacherSection) {
          setData(createTeacherLessonNotesDemoData(user.id));
          setPreviewMode(true);
          return;
        }
        setData(result);
        setPreviewMode(false);
      })
      .catch((e) => {
        if (ignore) return;
        console.warn('Lesson notes API unavailable; using preview data.', e);
        setData(createTeacherLessonNotesDemoData(user.id));
        setPreviewMode(true);
      });
    return () => {
      ignore = true;
    };
  }, [user.id, version]);

  if (!data) return <p className="text-sm text-slate-600">Loading lesson notes…</p>;

  const [sections, notes] = data;
  const teacherSections = sections.filter(
    (section) => String(section.teacher?.id) === String(user.id),
  );
  const section =
    teacherSections.find((item) => String(item.id) === sectionId) ??
    teacherSections[0] ??
    null;
  const sectionNotes = section
    ? notes
        .filter((note) => String(note.section?.id) === String(section.id))
        .sort((a, b) => (b.uploadedAt ?? '').localeCompare(a.uploadedAt ?? ''))
    : [];

  const closeUploadForm = () => {
    setShowUploadForm(false);
    setTitle('');
    setTopic('Topic 1');
    setFile(null);
    setFormMessage('');
  };

  const addPreviewNote = (event) => {
    event.preventDefault();
    setFormMessage('');
    if (!file) {
      setFormMessage('Choose a file to add to the preview.');
      return;
    }
    if (!previewMode) {
      setFormMessage(
        'File uploads are not connected to persistent storage yet. This file has not been uploaded.',
      );
      return;
    }

    const newNote = {
      id: `preview-upload-${notes.length + 1}`,
      section: { id: section.id },
      title: title.trim(),
      topic,
      fileUrl: file.name,
      uploadedAt: new Date().toISOString(),
    };
    setData(([currentSections, currentNotes]) => [
      currentSections,
      [...currentNotes, newNote],
    ]);
    setMessage('Added to this preview only; the file was not uploaded.');
    closeUploadForm();
  };

  return (
    <div className="mx-auto w-full max-w-7xl">
      <header className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-navy">Lesson notes</h1>
          {section ? (
            <div className="mt-1 flex flex-wrap items-center gap-3">
              <p className="text-sm font-medium text-iris">
                {section.courseCode} · Section {section.sectionName}
              </p>
              {teacherSections.length > 1 && (
                <>
                  <label className="sr-only" htmlFor="lesson-notes-section">
                    Select class section
                  </label>
                  <select
                    id="lesson-notes-section"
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
        </div>
        <button
          type="button"
          disabled={!section}
          onClick={() => {
            setFormMessage('');
            setShowUploadForm(true);
          }}
          className="rounded-xl bg-iris px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-iris-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-iris disabled:cursor-not-allowed disabled:opacity-50"
        >
          Upload notes
        </button>
      </header>

      {previewMode && (
        <div
          role="status"
          className="mb-4 flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between"
        >
          <p>
            Preview mode: sample lesson notes are shown because no class data is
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

      {message && (
        <p role="status" className="mb-4 text-sm text-slate-600">
          {message}
        </p>
      )}

      {section && (
        <div className="overflow-x-auto rounded-2xl border border-lavender">
          <table className="w-full min-w-[560px] border-collapse text-left text-sm">
            <thead className="bg-wash text-xs text-muted">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Title</th>
                <th scope="col" className="px-4 py-3 font-medium">Topic</th>
                <th scope="col" className="px-4 py-3 font-medium">Uploaded</th>
              </tr>
            </thead>
            <tbody>
              {sectionNotes.map((note) => {
                const href = previewMode ? null : safeUrl(note.fileUrl);
                const topicName =
                  note.topic ??
                  note.title.match(/\bTopic\s+\d+\b/i)?.[0] ??
                  (/midterm|final|all topics/i.test(note.title) ? 'All topics' : '—');
                return (
                  <tr key={note.id} className="border-t border-lavender/60">
                    <td className="px-4 py-3 text-navy">
                      <span className="mr-2 inline-flex min-w-9 justify-center rounded-md bg-wash px-1.5 py-1 text-[11px] font-semibold text-iris-dark">
                        {fileKind(note.fileUrl)}
                      </span>
                      {href ? (
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium text-navy hover:text-iris-dark hover:underline"
                        >
                          {note.title}
                        </a>
                      ) : (
                        <span className="font-medium">{note.title}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-iris-dark">{topicName}</td>
                    <td className="px-4 py-3 text-iris-dark">
                      {formatShort(note.uploadedAt) || '—'}
                    </td>
                  </tr>
                );
              })}
              {sectionNotes.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-4 py-8 text-center text-sm text-slate-500">
                    No lesson notes have been added to this section yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {showUploadForm && section && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeUploadForm();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="upload-notes-title"
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
          >
            <h2 id="upload-notes-title" className="text-xl font-bold text-slate-950">
              Upload lesson notes
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {section.courseCode} · Section {section.sectionName}
            </p>
            <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
              File storage is not connected yet. In preview mode, the selected
              file name is added to this screen only and is not uploaded.
            </p>
            <form onSubmit={addPreviewNote} className="mt-5 space-y-4">
              <label className="block text-sm font-medium text-slate-700">
                Title
                <input
                  required
                  maxLength={255}
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="e.g. Topic 3 - Lecture slides"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal outline-none focus:border-iris focus:ring-2 focus:ring-iris/20"
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Topic
                <select
                  value={topic}
                  onChange={(event) => setTopic(event.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal outline-none focus:border-iris focus:ring-2 focus:ring-iris/20"
                >
                  <option>Topic 1</option>
                  <option>Topic 2</option>
                  <option>Topic 3</option>
                  <option>All topics</option>
                </select>
              </label>
              <label className="block text-sm font-medium text-slate-700">
                File
                <input
                  type="file"
                  required
                  accept=".pdf,.doc,.docx,.ppt,.pptx"
                  onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                  className="mt-1 block w-full rounded-lg border border-slate-300 p-2 text-sm font-normal file:mr-3 file:rounded-md file:border-0 file:bg-wash file:px-3 file:py-1.5 file:font-semibold file:text-iris-dark"
                />
              </label>
              {formMessage && (
                <p role="alert" className="text-sm text-amber-900">{formMessage}</p>
              )}
              <div className="flex justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={closeUploadForm}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!previewMode}
                  className="rounded-lg bg-iris px-4 py-2 text-sm font-semibold text-white hover:bg-iris-dark disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {previewMode ? 'Add to preview' : 'Upload unavailable'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
