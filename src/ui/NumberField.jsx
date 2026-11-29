import { FieldError, Input, Label, Text, TextField } from 'react-aria-components';
import './controls.css';

const number = new Intl.NumberFormat('ru-RU');

export function NumberField({ name, label, min, max, step, required = true, unit, help, labelPrefix, labelAside, wide, value, onChange }) {
  return (
    <TextField
      className={wide ? 'field field-number field-wide' : 'field field-number'}
      name={name}
      type="number"
      inputMode="numeric"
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
        <div className="number-box">
          <Input className="number-input" min={min} max={max} step={step} />
          {unit && <span className="number-unit" aria-hidden="true">{unit}</span>}
        </div>
        {help && <Text slot="description" className="field-hint">{help}</Text>}
        <FieldError className="field-error">{({ validationDetails }) => {
          if (validationDetails.rangeUnderflow) return `Введите число от ${number.format(min)}.`;
          if (validationDetails.rangeOverflow) return `Введите число до ${number.format(max)}.`;
          if (validationDetails.stepMismatch) return 'Введите целое число.';
          return 'Введите число.';
        }}</FieldError>
      </div>
    </TextField>
  );
}
