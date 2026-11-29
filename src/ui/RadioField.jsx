import { FieldError, Label, Radio, RadioGroup, Text } from 'react-aria-components';
import './controls.css';

export function RadioField({ name, label, options, required = true, help, labelPrefix, labelAside, wide, value, onChange }) {
  return (
    <RadioGroup
      className={wide ? 'field field-wide' : 'field'}
      name={name}
      value={value}
      onChange={nextValue => onChange(name, nextValue)}
      isRequired={required}
      validationBehavior="native"
    >
      <div className="field-heading">
        <Label className="field-label">{labelPrefix}{label}</Label>
        {labelAside}
      </div>
      <div className="field-control">
        <div className="radio-options">
          {options.map(([key, text]) => (
            <Radio className="radio-option" value={key} key={key}>
              <span className="radio-mark" aria-hidden="true" />
              <span>{text}</span>
            </Radio>
          ))}
        </div>
        {help && <Text slot="description" className="field-hint">{help}</Text>}
        <FieldError className="field-error">Выберите вариант.</FieldError>
      </div>
    </RadioGroup>
  );
}
