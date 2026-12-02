import { Link } from 'react-router-dom'
import Checkbox from '../ui/Checkbox'
import { PATHS } from '../../routing/paths'
import { account } from '../../content/es'
import type { RegisterFormValues } from '../../hooks/useRegisterForm'

const { register: text } = account
const LINK = 'text-blue-strong underline underline-offset-4'

type Props = {
  values: Pick<RegisterFormValues, 'terms' | 'privacy' | 'marketing'>
  onChange: (key: 'terms' | 'privacy' | 'marketing', checked: boolean) => void
}

/** Aceptación expresa de términos y privacidad (se abren en otra pestaña para no perder el formulario). */
export default function LegalChecks({ values, onChange }: Props) {
  return (
    <div className="grid gap-3">
      <Checkbox id="reg-terms" name="terms" label={text.acceptTerms} checked={values.terms} onChange={(e) => onChange('terms', e.target.checked)}>
        <Link to={PATHS.terms} target="_blank" className={LINK}>{text.readTerms}</Link>
      </Checkbox>
      <Checkbox id="reg-privacy" name="privacy" label={text.acceptPrivacy} checked={values.privacy} onChange={(e) => onChange('privacy', e.target.checked)}>
        <Link to={PATHS.privacy} target="_blank" className={LINK}>{text.readPrivacy}</Link>
      </Checkbox>
      <Checkbox id="reg-marketing" name="marketing" label={text.marketing} checked={values.marketing} onChange={(e) => onChange('marketing', e.target.checked)} />
    </div>
  )
}
