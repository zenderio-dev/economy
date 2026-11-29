import { Checkbox, CheckboxGroup, FieldError, Label } from 'react-aria-components';
import './controls.css';

const emptySelection = [];

export function CheckboxField({ name, label, labelPrefix, labelAside, options, exclusiveOption, value, onChange, wide }) {
  const selection = value || emptySelection;

  function select(next) {
    if (exclusiveOption && !selection.includes(exclusiveOption) && next.includes(exclusiveOption)) {
      onChange(name, [exclusiveOption]);
      return;
    }
    onChange(name, next.filter(option => option !== exclusiveOption));
  }

  return (
    <CheckboxGroup
      className={wide ? 'field field-wide' : 'field'}
      name={name}
      value={selection}
      onChange={select}
      isRequired
      validationBehavior="native"
    >
      <div className="field-heading">
        <Label className="field-label">{labelPrefix}{label}</Label>
        {labelAside}
      </div>
      <div className="field-control">
        <div className="checkbox-options">
          {options.map(([key, text]) => (
            <Checkbox className="checkbox-option" key={key} value={key}>
              <span className="checkbox-mark" aria-hidden="true" />
              <span>{text}</span>
            </Checkbox>
          ))}
        </div>
        <FieldError className="field-error">Отметьте подходящий вариант.</FieldError>
      </div>
    </CheckboxGroup>
  );
}
