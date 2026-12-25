import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { mdcatSubjects } from '../pages/platformContent'
import { useAuth } from '../context/AuthContext'
import { subjectSummaryQuery } from '../services/dataQueries'

const EXTRA_CATEGORIES = [
  { id: 'flps', name: 'FLPs', theme: 'purple', icon: 'layers', description: 'Full Length Papers (200 MCQs)' },
  { id: 'past-papers', name: 'Past Papers', theme: 'rose', icon: 'file', description: 'MDCAT & NUMS Past Papers' },
]

const ALL_BANK_CATEGORIES = [...mdcatSubjects, ...EXTRA_CATEGORIES]

export default function useMcqSubjectSummary() {
  const { user } = useAuth()
  const query = useQuery({
    ...subjectSummaryQuery(user),
    placeholderData: (previousData) => previousData,
  })
  const subjects = useMemo(() => {
    const summary = query.data || []
    return ALL_BANK_CATEGORIES.map((subject) => {
      const match = summary.find(
        (item) =>
          item.id === subject.id ||
          String(item.name || item.subject || '').toLowerCase() === subject.name.toLowerCase() ||
          (subject.id === 'flps' && (item.id === 'full-length-papers' || /full\s*length|flp/i.test(String(item.name || item.subject || ''))))
      )
      return {
        ...subject,
        totalChapters: Number(match?.totalChapters) || 0,
        totalMcqs: Number(match?.totalMcqs) || 0,
      }
    })
  }, [query.data])
  const loading = query.isPending

  const totals = useMemo(() => ({
    totalMcqs: subjects.reduce((sum, subject) => sum + (subject.totalMcqs || 0), 0),
    totalChapters: subjects.reduce((sum, subject) => sum + (subject.totalChapters || 0), 0),
  }), [subjects])

  const teacherSummary = useMemo(() => (
    subjects.map((subject) => ({
      subject: subject.name,
      chapters: subject.totalChapters || 0,
      mcqs: subject.totalMcqs || 0,
      uploadedBy: subject.totalMcqs > 0 ? 'Live bank data' : 'No uploads yet',
    }))
  ), [subjects])

  return { subjects, totals, teacherSummary, loading }
}
