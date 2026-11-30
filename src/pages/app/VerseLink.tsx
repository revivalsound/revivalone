import { Navigate, useParams } from 'react-router-dom'

/** Shared verse links (/v/BSB/JHN/3/16-18) open the chapter at the first verse. */
export default function VerseLink() {
  const { translation = 'BSB', book = '', chapter = '1', verses = '' } = useParams()
  const first = Number.parseInt(verses, 10)
  return <Navigate replace to={`/bible/${translation}/${book}/${chapter}${first ? `#v${first}` : ''}`} />
}
