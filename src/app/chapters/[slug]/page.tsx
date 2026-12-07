import { notFound } from 'next/navigation'
import { getChapter, getChapterMetas, getNeighbors } from '@/lib/content'
import { renderMarkdown, highlightCode } from '@/lib/md'
import { SectionNavBar, SectionRail, type NavSection } from '@/components/ChapterNav'
import Quiz from '@/components/Quiz'
import TaskList from '@/components/TaskList'
import CodeLab from '@/components/CodeLab'
import SnippetBlock from '@/components/SnippetBlock'
import WrittenQuestions from '@/components/WrittenQuestions'
import ChapterFooter from '@/components/ChapterFooter'
import SimulatorHost from '@/components/simulator/SimulatorHost'
import { getSimulatorsForChapter } from '@/lib/simulators'

// Fully static prerendered pages — blocking shell is correct here.
export const instant = false

export async function generateStaticParams() {
  return getChapterMetas().map((m) => ({ slug: m.slug }))
}

export async function generateMetadata(props: PageProps<'/chapters/[slug]'>) {
  const { slug } = await props.params
  const chapter = getChapter(slug)
  if (!chapter) return { title: 'Chapter not found' }
  return {
    title: `${chapter.meta.number}. ${chapter.meta.title}`,
    description: `${chapter.meta.title} — Hinglish theory, diagrams, JS code aur practice.`,
  }
}

function SectionHead({ n, eyebrow, desc }: { n: string; eyebrow: string; desc: string }) {
  return (
    <div className="mb-5">
      <span className="eyebrow text-signal">
        {n} · {eyebrow}
      </span>
      <p className="mt-1.5 text-sm text-muted">{desc}</p>
    </div>
  )
}

function Pending({ what }: { what: string }) {
  return (
    <div className="rounded-xl border border-dashed border-line-strong bg-surface px-5 py-6 text-sm text-muted">
      Is chapter ka {what} abhi tayyar ho raha hai. Filhaal neeche wale detailed notes padho —
      diagram sab usi mein hain.
    </div>
  )
}

export default async function ChapterPage(props: PageProps<'/chapters/[slug]'>) {
  const { slug } = await props.params
  const chapter = getChapter(slug)
  if (!chapter) notFound()

  const { meta, module } = chapter
  const { prev, next } = getNeighbors(slug)

  const theory = chapter.hinglishMd ? await renderMarkdown(chapter.hinglishMd) : null
  const lesson = await renderMarkdown(chapter.lessonMd)

  const snippets = await Promise.all(
    (chapter.code?.snippets ?? []).map(async (s) => ({
      ...s,
      html: await highlightCode(s.code, 'javascript'),
    }))
  )

  const practice = chapter.practice
  const chapterSims = getSimulatorsForChapter(slug)
  const sections: NavSection[] = [
    ...(chapterSims.length
      ? [{ id: 'simulator', label: 'Simulator', headings: chapterSims.map((s) => ({ id: `sim-${s.id}`, text: s.title, depth: 2 })) }]
      : []),
    { id: 'theory', label: 'Hinglish theory', headings: theory?.toc ?? [] },
    { id: 'notes', label: 'Detailed notes', headings: lesson.toc },
    {
      id: 'code',
      label: 'JS code',
      headings: snippets.map((s) => ({ id: `snippet-${s.id}`, text: s.title, depth: 2 })),
    },
    { id: 'tasks', label: 'Tasks', headings: [] },
    {
      id: 'practice',
      label: 'Practice',
      headings: [
        ...(practice?.quiz?.length ? [{ id: 'quiz', text: 'Quiz', depth: 2 }] : []),
        ...(practice?.questions?.length ? [{ id: 'sawaal', text: 'Interview questions', depth: 2 }] : []),
        ...(practice?.challenges?.length ? [{ id: 'lab', text: 'Coding lab', depth: 2 }] : []),
      ],
    },
  ]

  return (
    <>
      {/* ── chapter band ── */}
      <div className="grid-paper border-b border-line bg-surface">
        <div className="mx-auto max-w-6xl px-5 py-9">
          <p className="eyebrow text-wire">
            {module ? `${module.title} · ${module.level}` : 'curriculum'} · chapter{' '}
            {String(meta.number).padStart(2, '0')}/28
          </p>
          <div className="mt-3 flex items-baseline gap-4">
            <span className="font-mono text-3xl font-semibold leading-none text-signal sm:text-4xl">
              {String(meta.number).padStart(2, '0')}
            </span>
            <h1 className="font-display text-2xl font-bold leading-tight tracking-tight text-ink sm:text-4xl">
              {meta.title}
            </h1>
          </div>
          <div className="mt-4 flex flex-wrap gap-2 font-mono text-[11px] text-muted">
            {theory && <span className="rounded border border-line px-2 py-0.5">hinglish theory</span>}
            <span className="rounded border border-line px-2 py-0.5">{lesson.toc.length} sections</span>
            {snippets.length > 0 && (
              <span className="rounded border border-line px-2 py-0.5">{snippets.length} js snippets</span>
            )}
            {practice?.tasks?.length ? (
              <span className="rounded border border-line px-2 py-0.5">{practice.tasks.length} tasks</span>
            ) : null}
            {practice?.quiz?.length ? (
              <span className="rounded border border-line px-2 py-0.5">{practice.quiz.length} quiz</span>
            ) : null}
          </div>
        </div>
      </div>

      <SectionNavBar sections={sections} />

      <div className="mx-auto grid max-w-6xl gap-12 px-5 py-10 lg:grid-cols-[minmax(0,1fr)_220px]">
        <article className="min-w-0 max-w-3xl space-y-16">
          {chapterSims.length > 0 && (
            <section id="simulator" className="scroll-mt-32">
              <SectionHead
                n="↗"
                eyebrow="simulator"
                desc="Pehle theory padho — phir yahan haath se ghuma ke confirm karo."
              />
              <SimulatorHost sims={chapterSims} chapterSlug={slug} />
            </section>
          )}

          {/* ── theory ── */}
          <section id="theory" className="scroll-mt-32">
            <SectionHead n="01" eyebrow="hinglish theory" desc="Pehle apni bhasha mein poora concept." />
            {theory ? (
              <div className="prose-nd" dangerouslySetInnerHTML={{ __html: theory.html }} />
            ) : (
              <Pending what="Hinglish theory" />
            )}
          </section>

          {/* ── detailed notes ── */}
          <section id="notes" className="scroll-mt-32">
            <SectionHead
              n="02"
              eyebrow="detailed notes"
              desc="Original repo notes + diagrams — ab ye sirf revise lagega."
            />
            <div className="prose-nd" dangerouslySetInnerHTML={{ __html: lesson.html }} />
          </section>

          {/* ── code ── */}
          <section id="code" className="scroll-mt-32">
            <SectionHead
              n="03"
              eyebrow="js code"
              desc="Concept ka runnable JavaScript — padho, copy karo, apne project mein daalo."
            />
            {snippets.length > 0 ? (
              <div className="space-y-6">
                {snippets.map((s) => (
                  <div key={s.id} id={`snippet-${s.id}`} className="scroll-mt-32">
                    <SnippetBlock title={s.title} note={s.note} html={s.html} raw={s.code} />
                  </div>
                ))}
              </div>
            ) : (
              <Pending what="code snippets" />
            )}
          </section>

          {/* ── tasks ── */}
          <section id="tasks" className="scroll-mt-32">
            <SectionHead
              n="04"
              eyebrow="tasks"
              desc="Padhne se nahi — karne se. Chhote hands-on kaam, checklist style."
            />
            {practice?.tasks?.length ? (
              <TaskList slug={slug} tasks={practice.tasks} />
            ) : (
              <Pending what="task list" />
            )}
          </section>

          {/* ── practice ── */}
          <section id="practice" className="scroll-mt-32 space-y-12">
            <SectionHead
              n="05"
              eyebrow="practice"
              desc="Quiz se pakko karo, interview sawaalon se bolna seekho, lab se code karke dikhao."
            />

            {practice?.quiz?.length ? (
              <div id="quiz" className="scroll-mt-32">
                <h3 className="mb-4 font-display text-lg font-bold text-ink">
                  Quiz — khud ko check karo
                </h3>
                <Quiz slug={slug} items={practice.quiz} />
              </div>
            ) : null}

            {practice?.questions?.length ? (
              <div id="sawaal" className="scroll-mt-32">
                <h3 className="mb-4 font-display text-lg font-bold text-ink">
                  Interview questions — bolke dekho
                </h3>
                <WrittenQuestions items={practice.questions} />
              </div>
            ) : null}

            {practice?.challenges?.length ? (
              <div id="lab" className="scroll-mt-32">
                <h3 className="mb-4 font-display text-lg font-bold text-ink">
                  Coding lab — ab likh ke dikhao
                </h3>
                <div className="space-y-6">
                  {practice.challenges.map((c) => (
                    <CodeLab key={c.id} slug={slug} challenge={c} />
                  ))}
                </div>
              </div>
            ) : null}

            {!practice && <Pending what="practice kit" />}
          </section>
        </article>

        <aside className="hidden lg:block">
          <SectionRail sections={sections} />
        </aside>
      </div>

      <ChapterFooter slug={slug} prev={prev} next={next} />
    </>
  )
}
