import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { Button } from '../ui/button'
import { SelectInput } from '../ui/select-input'
import { StatusMessage } from '../ui/status-message'
import { TextArea } from '../ui/text-area'
import { TextInput } from '../ui/text-input'
import { AgentOutput } from './agent-output'
import type { AgentFormState } from '../../hooks/usePanelAgents'
import { toggleOption } from '../../utils/agentForm'
import { panel } from '../../content/es'

/**
 * Formulario para ejecutar un agente: los campos los describe la API (`form`), así la empresa llena
 * datos en vez de escribir JSON. Debajo, el resultado de la ejecución en forma legible.
 */
@Component({
  selector: 'bva-panel-agent-form',
  imports: [Button, SelectInput, StatusMessage, TextArea, TextInput, AgentOutput],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-3 border-t border-edge pt-3' },
  template: `
    <form novalidate (submit)="$event.preventDefault(); a().run()" class="flex flex-col gap-3">
      @if (!a().advanced()) {
        <p class="m-0 text-xs font-semibold">{{ text.formTitle }}</p>
        @for (field of a().fields(); track field.name) {
          @switch (field.kind) {
            @case ('textarea') {
              <bva-text-area [id]="id(field.name)" [name]="field.name" [label]="label(field)" [rows]="4" [required]="!!field.required" [value]="str(field.name)" (valueChange)="a().setValue(field.name, $event)" />
            }
            @case ('select') {
              <bva-select-input [id]="id(field.name)" [label]="label(field)" [options]="field.options ?? []" [value]="str(field.name)" (valueChange)="a().setValue(field.name, $event)" />
            }
            @case ('multiselect') {
              <fieldset class="m-0 flex flex-col gap-2 border-0 p-0">
                <legend class="mb-2 text-[0.9rem] font-semibold">{{ label(field) }}</legend>
                <div class="flex flex-wrap gap-3">
                  @for (option of field.options ?? []; track option.value) {
                    <label class="flex items-center gap-1.5 text-sm">
                      <input type="checkbox" [checked]="list(field.name).includes(option.value)" (change)="a().setValue(field.name, toggle(field.name, option.value))" />
                      {{ option.label }}
                    </label>
                  }
                </div>
              </fieldset>
            }
            @default {
              <bva-text-input
                [id]="id(field.name)"
                [name]="field.name"
                [label]="label(field)"
                [type]="field.kind"
                [required]="!!field.required"
                [placeholder]="field.placeholder"
                [min]="field.min"
                [max]="field.max"
                [value]="str(field.name)"
                (valueChange)="a().setValue(field.name, $event)"
              />
            }
          }
          @if (field.help) {
            <p class="-mt-1 m-0 text-xs text-dim">{{ field.help }}</p>
          }
        }
      } @else {
        <label [attr.for]="id('json')" class="text-xs font-semibold">{{ text.input }}</label>
        <textarea [id]="id('json')" [value]="a().input()" (input)="a().input.set($any($event.target).value)" rows="6" spellcheck="false" class="rounded-sm border border-muted-on-dark bg-surface p-2 font-mono text-xs"></textarea>
      }
      <div class="flex flex-wrap items-center gap-3">
        <bva-button type="submit" [disabled]="a().state().status === 'sending'">{{ a().state().status === 'sending' ? text.running : text.run }}</bva-button>
        <bva-status-message [tone]="a().state().status === 'error' ? 'error' : a().state().status === 'ok' ? 'ok' : 'neutral'">{{ a().state().message }}</bva-status-message>
      </div>
      @if (a().fields().length) {
        <button type="button" (click)="a().toggleAdvanced()" class="cursor-pointer self-start text-xs text-dim hover:underline">{{ a().advanced() ? text.backToForm : text.advanced }}</button>
      }
    </form>
    @if (showResult() && a().lastRun(); as run) {
      <div class="rounded-md bg-mist p-3 dark:bg-subtle">
        <p class="m-0 mb-2 text-sm font-semibold">{{ text.resultTitle }}</p>
        @if (run.output) {
          <bva-agent-output [output]="run.output" [reviewReason]="run.reviewReason" />
        } @else if (run.error) {
          <p class="m-0 text-sm text-error">{{ run.error }}</p>
        }
      </div>
    }
  `,
})
export class PanelAgentForm {
  readonly a = input.required<AgentFormState>()
  /** La sección de cada agente muestra el resultado aparte, con sus acciones. */
  readonly showResult = input(true)
  readonly slug = input.required<string>()
  protected readonly text = panel.agents
  protected readonly id = (name: string) => `run-${this.slug()}-${name.replace('.', '-')}`
  protected readonly label = (field: { label: string; required?: boolean }) => (field.required ? `${field.label} *` : field.label)
  protected readonly str = (name: string) => {
    const value = this.a().values()[name]
    return Array.isArray(value) ? '' : (value ?? '')
  }
  protected readonly list = (name: string) => {
    const value = this.a().values()[name]
    return Array.isArray(value) ? value : []
  }
  protected readonly toggle = (name: string, option: string) => toggleOption(this.list(name), option)
}
