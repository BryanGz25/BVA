import OptionGroup from './OptionGroup'
import IdeaSummaryStep from './IdeaSummaryStep'
import TextArea from '../ui/TextArea'
import TextInput from '../ui/TextInput'
import { customIdea as text } from '../../content/es'
import type { CustomIdeaApi } from '../../hooks/useCustomIdea'

const one = (id: string | null) => (id ? [id] : [])

/** Contenido del paso actual del asistente de ideas. */
export default function IdeaStepBody({ api, error }: { api: CustomIdeaApi; error: string | null }) {
  const { state, stepId, actions } = api
  const { fields } = text
  switch (stepId) {
    case 'tipo':
      return (
        <OptionGroup
          legend={text.steps[0].title}
          options={text.kinds}
          selected={state.kinds}
          onSelect={(id) => actions.toggle('kinds', id)}
          multiple
          layout="cards"
        />
      )
    case 'problema':
      return (
        <div className="flex flex-col gap-5">
          <TextArea
            id="idea-problem"
            name="problem"
            label={fields.problem}
            value={state.problem}
            onChange={(e) => actions.setText('problem', e.target.value)}
            error={error ?? undefined}
            rows={5}
            required
          />
          <p className="-mt-3 text-[0.8rem] text-muted">{fields.problemPlaceholder}</p>
          <OptionGroup
            legend={fields.today}
            options={text.today}
            selected={state.today}
            onSelect={(id) => actions.toggle('today', id)}
            multiple
          />
        </div>
      )
    case 'personas':
      return (
        <div className="flex flex-col gap-6">
          <OptionGroup legend={fields.users} options={text.users} selected={state.users} onSelect={(id) => actions.toggle('users', id)} multiple />
          <OptionGroup legend={fields.size} options={text.sizes} selected={one(state.size)} onSelect={(id) => actions.pick('size', id)} />
        </div>
      )
    case 'plan':
      return (
        <div className="flex flex-col gap-6">
          <OptionGroup legend={fields.timeline} options={text.timelines} selected={one(state.timeline)} onSelect={(id) => actions.pick('timeline', id)} />
          <OptionGroup legend={fields.budget} options={text.budgets} selected={one(state.budget)} onSelect={(id) => actions.pick('budget', id)} />
          <TextInput
            id="idea-business"
            name="business"
            label={fields.business}
            autoComplete="organization"
            value={state.business}
            onChange={(e) => actions.setText('business', e.target.value)}
          />
        </div>
      )
    default:
      return <IdeaSummaryStep api={api} />
  }
}
