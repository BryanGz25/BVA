import SectionHeading from '../ui/SectionHeading'
import { SUCCESS_STORIES, type SuccessStory } from '../../config/successStories'
import { stories as text } from '../../content/es'

/** Casos de éxito reales (config/successStories.ts). Sin casos no se muestra nada. */
export default function SuccessStories({ items = SUCCESS_STORIES }: { items?: readonly SuccessStory[] }) {
  if (items.length === 0) return null
  return (
    <section className="bg-mist py-24 max-[860px]:py-16" aria-labelledby="casos-title">
      <div className="page-container flex flex-col gap-10">
        <SectionHeading id="casos-title" eyebrow={text.eyebrow} title={text.title} />
        <ul className="m-0 grid list-none grid-cols-3 gap-grid p-0 max-[960px]:grid-cols-1">
          {items.map((story) => (
            <li key={story.business} className="flex flex-col gap-3 rounded-lg border border-line bg-white p-6">
              <h3 className="text-[1.2rem]">{story.business}</h3>
              <p className="text-muted">{story.summary}</p>
              <p className="font-semibold">
                {text.result}: {story.result}
              </p>
              {story.quote && (
                <blockquote className="m-0 border-l-4 border-blue pl-4 text-[0.95rem]">
                  <p>«{story.quote.text}»</p>
                  <footer className="mt-1 text-[0.85rem] text-muted">{story.quote.author}</footer>
                </blockquote>
              )}
              {story.reviewUrl && (
                <a href={story.reviewUrl} target="_blank" rel="noopener noreferrer" className="mt-auto font-semibold text-blue-strong">
                  {text.review} ↗
                </a>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
