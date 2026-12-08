import { useEffect, useState } from 'react'
import { api } from '../api'
import { useAuth } from '../auth'
import { buildStudentData } from '../lib/student'

// Loads everything a student page needs from the existing backend endpoints.
export function useStudentData() {
  const { user } = useAuth()
  const [state, setState] = useState({ loading: true, error: '', data: null })

  useEffect(() => {
    let ignore = false
    Promise.all([
      api.list('enrollments'),
      api.list('assessments'),
      api.list('scores'),
      api.list('announcements'),
      api.list('lesson-notes'),
    ])
      .then(([enrollments, assessments, scores, announcements, notes]) => {
        if (ignore) return
        setState({
          loading: false,
          error: '',
          data: buildStudentData(user.id, {
            enrollments,
            assessments,
            scores,
            announcements,
            notes,
          }),
        })
      })
      .catch((err) => {
        if (!ignore) setState({ loading: false, error: err.message, data: null })
      })
    return () => {
      ignore = true
    }
  }, [user.id])

  return state
}