const SCORE_VALUES = [50, 70, 82, 84, 84, 84, 90, 92, 94, 94];
const LOGIN_COUNTS = [2, 1, 3, 5, 4, 6, 8, 3, 2, 7];

export function createTeacherDemoData(teacherId) {
  const section = {
    id: 'preview-section',
    teacher: { id: teacherId },
    courseCode: 'CSIT321',
    courseTitle: 'Software Engineering Project',
    sectionName: 'G5',
    term: '2026',
  };
  const assessment = {
    id: 'preview-assessment',
    section: { id: section.id },
    title: 'Current average',
    maxScore: 100,
  };
  const students = SCORE_VALUES.map((score, index) => ({
    id: `preview-student-${index + 1}`,
    fullName: `Student ${String.fromCharCode(65 + index)}`,
  }));
  const enrollments = students.map((student) => ({
    id: `preview-enrollment-${student.id}`,
    section: { id: section.id },
    student,
  }));
  const scores = students.map((student, index) => ({
    id: `preview-score-${student.id}`,
    student: { id: student.id },
    assessment: { id: assessment.id, maxScore: assessment.maxScore },
    score: SCORE_VALUES[index],
  }));
  const logins = students.flatMap((student, index) =>
    Array.from({ length: LOGIN_COUNTS[index] }, (_, loginIndex) => ({
      id: `preview-login-${student.id}-${loginIndex + 1}`,
      student: { id: student.id },
      loginTime: null,
    })),
  );

  return [[section], enrollments, [assessment], scores, logins, []];
}

export function createTeacherScoresDemoData(teacherId) {
  const [sections, enrollments] = createTeacherDemoData(teacherId);
  const assessment = {
    id: 'preview-quiz-4',
    section: { id: sections[0].id },
    type: 'Quiz',
    topic: 'Topic 3',
    title: 'Quiz 4',
    maxScore: 25,
    dateGiven: '2026-11-24',
  };
  const values = [14, 17, 19, 22, 24, 20, 18, 21];
  const studentRows = enrollments.slice(0, values.length);
  const scores = studentRows.map((enrollment, index) => ({
    id: `preview-quiz-score-${index + 1}`,
    student: { id: enrollment.student.id },
    assessment: { id: assessment.id, maxScore: assessment.maxScore },
    score: values[index],
  }));

  return [sections, studentRows, [assessment], scores];
}

export function createTeacherStudentsDemoData(teacherId) {
  const section = {
    id: 'preview-section',
    teacher: { id: teacherId },
    courseCode: 'CSIT321',
    courseTitle: 'Software Engineering Project',
    sectionName: 'G5',
    term: '2026',
  };
  const students = ['A', 'B', 'C', 'D', 'E', 'F'].map((letter, index) => ({
    id: `preview-student-${index + 1}`,
    fullName: `Student ${letter}`,
  }));
  const assessments = [
    ['Quiz 1', 'Topic 2', '2026-11-03'],
    ['Activity 1', 'Topic 1', '2026-11-08'],
    ['Quiz 2', 'Topic 1', '2026-11-15'],
    ['Quiz 3', 'Topic 2', '2026-11-20'],
    ['Activity 2', 'Topic 3', '2026-11-24'],
    ['Quiz 4', 'Topic 3', '2026-11-28'],
  ].map(([title, topic, dateGiven], index) => ({
    id: `preview-student-assessment-${index + 1}`,
    section: { id: section.id },
    type: title.startsWith('Quiz') ? 'Quiz' : 'Activity',
    title,
    topic,
    maxScore: 100,
    dateGiven,
  }));
  const scoreHistory = [
    [49, 51, 78, 70, 64, 56],
    [68, 72, 70, 70, 70, 70],
    [70, 72, 76, 74, 76, 76],
    [90, 86, 88, 87, 90, 87],
    [95, 93, 96, 92, 95, 93],
    [84, 78, 82, 80, 85, 83],
  ];
  const enrollments = students.map((student, index) => ({
    id: `preview-student-enrollment-${index + 1}`,
    section: { id: section.id },
    student,
  }));
  const scores = students.flatMap((student, studentIndex) =>
    assessments.map((assessment, assessmentIndex) => ({
      id: `preview-student-score-${studentIndex + 1}-${assessmentIndex + 1}`,
      student: { id: student.id },
      assessment: { id: assessment.id, maxScore: assessment.maxScore },
      score: scoreHistory[studentIndex][assessmentIndex],
    })),
  );
  const loginDaysAgo = [5, 2, 1, 0, 3, 6];
  const loginCounts = [1, 2, 1, 7, 3, 1];
  const logins = students.flatMap((student, studentIndex) =>
    Array.from({ length: loginCounts[studentIndex] }, (_, loginIndex) => {
      const daysAgo = Math.min(loginDaysAgo[studentIndex] + loginIndex, 6);
      return {
        id: `preview-student-login-${studentIndex + 1}-${loginIndex + 1}`,
        student: { id: student.id },
        loginTime: new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString(),
      };
    }),
  );

  return [[section], enrollments, assessments, scores, logins];
}

export function createTeacherLessonNotesDemoData(teacherId) {
  const section = {
    id: 'preview-section',
    teacher: { id: teacherId },
    courseCode: 'CSIT321',
    courseTitle: 'Software Engineering Project',
    sectionName: 'G5',
    term: '2026',
  };
  const notes = [
    ['Topic 3 - Lecture slides', 'Topic 3', 'pdf', '2026-11-25T10:00:00'],
    ['Topic 3 - Practice problems', 'Topic 3', 'doc', '2026-11-25T09:00:00'],
    ['Topic 2 - Lecture slides', 'Topic 2', 'pdf', '2026-11-08T10:00:00'],
    ['Midterm review', 'All topics', 'ppt', '2026-11-14T10:00:00'],
    ['Topic 1 - Lecture slides', 'Topic 1', 'pdf', '2026-10-11T10:00:00'],
  ].map(([title, topic, extension, uploadedAt], index) => ({
    id: `preview-lesson-note-${index + 1}`,
    section: { id: section.id },
    title,
    topic,
    fileUrl: `preview.${extension}`,
    uploadedAt,
  }));

  return [[section], notes];
}

export function createTeacherAnnouncementsDemoData(teacherId) {
  const [sections] = createTeacherDemoData(teacherId);
  const section = sections[0];
  const announcements = [
    [
      'Quiz 5 moved to Friday',
      'Review the Topic 3 notes before then.',
      '2026-11-25T10:00:00',
    ],
    [
      'Midterm scores are posted',
      'Check your Scores page to see your results.',
      '2026-11-18T10:00:00',
    ],
    [
      'Topic 2 notes uploaded',
      'You can find them under Lesson notes.',
      '2026-11-08T10:00:00',
    ],
  ].map(([title, body, postedAt], index) => ({
    id: `preview-announcement-${index + 1}`,
    section: { id: section.id },
    teacher: { id: teacherId },
    title,
    body,
    postedAt,
  }));

  return [[section], announcements];
}
