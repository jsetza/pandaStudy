import { useEffect, useState } from 'react'
import { Editor } from './Editor'
import { Library } from './Library'
import { NotesTour, tourSeen } from './PandaLife'
import { IpadWelcome } from './IpadWelcome'
import { getNotebook, seedIfEmpty, seedLiveDemo, type Notebook } from './store'
import { loadCfg } from '../app/llm'
import worksheetUrl from '../app/worksheet.png'
import practiceUrl from './demo/math-practice.png'
import quizUrl from './demo/math-quiz.png'
import gatsbyUrl from './demo/english-gatsby.png'

// #/nb/<id> opens a notebook, so reloading the home-screen app keeps your place.
export default function NotesApp() {
  const [ready, setReady] = useState(false)
  const [open, setOpen] = useState<Notebook | null>(null)
  const [tour, setTour] = useState(false)
  const [welcomeDone, setWelcomeDone] = useState(false)

  useEffect(() => {
    // With a judge pass, add the live-demo notebooks first (they stand in for the usual starters).
    const live = loadCfg().pass ? seedLiveDemo({ calc: worksheetUrl, practice: practiceUrl, quiz: quizUrl, gatsby: gatsbyUrl }).catch(() => {}) : Promise.resolve()
    live.then(() => seedIfEmpty(worksheetUrl)).finally(async () => {
      const id = location.hash.match(/^#\/nb\/(.+)$/)?.[1]
      if (id) setOpen((await getNotebook(id)) || null)
      setReady(true)
      if (!tourSeen()) setTour(true)
    })
    const onHash = async () => {
      const id = location.hash.match(/^#\/nb\/(.+)$/)?.[1]
      setOpen(id ? (await getNotebook(id)) || null : null)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  if (!ready) return null
  return (
    <>
      {open ? (
        <Editor key={open.id} initial={open} onBack={() => (location.hash = '')} onTour={() => setTour(true)} />
      ) : (
        <Library onOpen={(nb) => (location.hash = `#/nb/${nb.id}`)} onTour={() => setTour(true)} />
      )}
      <IpadWelcome onDone={() => setWelcomeDone(true)} />
      {tour && welcomeDone && <NotesTour onClose={() => setTour(false)} />}
    </>
  )
}