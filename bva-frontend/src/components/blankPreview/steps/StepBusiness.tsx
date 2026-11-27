import ChoiceTile from '../../ui/ChoiceTile'
import ShortcutCallout from '../../ui/ShortcutCallout'
import { blankPreview, wizard } from '../../../content/es'
import { LAST_STEP } from '../../../utils/blankPreview'
import type { StepProps } from './stepTypes'

/** Paso 1: tipo de negocio. Cada plantilla llena la página con textos, colores y productos de ejemplo. */
export default function StepBusiness({ draft, actions }: StepProps) {
  return (
    <div className="flex flex-col gap-4">
      <div
        role="group"
        aria-label={blankPreview.steps[0].title}
        className="grid grid-cols-2 gap-3 max-[420px]:grid-cols-1"
      >
        {blankPreview.templates.map((template) => (
          <ChoiceTile
            key={template.id}
            selected={draft.template === template.id}
            onSelect={() => actions.chooseTemplate(template.id)}
            className="flex flex-col gap-2 p-4 pr-8"
          >
            <span
              aria-hidden="true"
              className="size-7 rounded-full border border-[rgba(0,0,0,0.08)]"
              style={{ background: template.color }}
            />
            <span className="font-semibold leading-snug">{template.label}</span>
            <span className="text-[0.8rem] leading-snug text-muted">{template.hint}</span>
          </ChoiceTile>
        ))}
      </div>
      <ShortcutCallout
        hint={wizard.shortcutBlankHint}
        label={wizard.shortcutBlank}
        onClick={() => actions.goTo(LAST_STEP)}
      />
    </div>
  )
}
