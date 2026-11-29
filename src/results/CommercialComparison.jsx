import { companyCapitalMinimum } from '../domain/selection.mjs';
import { guidance } from '../domain/guidance.mjs';

const currency = new Intl.NumberFormat('ru-RU', {
  style: 'currency', currency: 'RUB', maximumFractionDigits: 0,
});

const minimumCapital = funding => currency.format(companyCapitalMinimum(funding));

const profiles = {
  ip: ['ИП', 'Один предприниматель', 'Личная имущественная ответственность', 'Уставный капитал не требуется'],
  llc: ['ООО', 'Доли участников', 'Обычно в пределах стоимости доли', minimumCapital('partners')],
  jsc: ['Непубличное АО', 'Акции', 'Обычно в пределах стоимости акций', minimumCapital('shares')],
  pao: ['ПАО', 'Акции с возможностью публичного размещения', 'Обычно в пределах стоимости акций', minimumCapital('public')],
  soloFarm: ['КФХ без юрлица', 'Фермерское хозяйство одного гражданина', 'Личная имущественная ответственность', 'Уставный капитал не требуется'],
  farm: ['КФХ', 'Общее хозяйство с личным участием', 'Субсидиарная ответственность членов', 'Имущественные вклады членов'],
  coop: ['Производственный кооператив', 'Паи, один голос на члена', 'Субсидиарная ответственность членов', 'Паевые взносы членов'],
};

const criteria = ['Участие в проекте', 'Риск для владельцев', 'Капитал и вклады'];

export function CommercialComparison({ ranking }) {
  const alternatives = ranking.filter(row => row.excluded.length === 0 && Object.hasOwn(profiles, row.key)).slice(0, 2);
  if (alternatives.length < 2) return null;

  return (
    <section className="form-comparison">
      <h3 id="commercial-comparison-title">Чем отличаются возможные формы</h3>
      <div className="table-wrap" role="region" aria-labelledby="commercial-comparison-title" tabIndex={0}>
        <table>
          <thead>
            <tr>
              <th scope="col">Условие</th>
              {alternatives.map(({ key }) => <th scope="col" key={key}>{profiles[key][0]}</th>)}
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">По вашим ответам</th>
              {alternatives.map(({ key, pending }) => (
                <td key={key}>{pending.length ? pending.join(' ') : 'Подходит по ответам'}</td>
              ))}
            </tr>
            {criteria.map((label, index) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                {alternatives.map(({ key }) => <td key={key}>{profiles[key][index + 1]}</td>)}
              </tr>
            ))}
            <tr>
              <th scope="row">Правила</th>
              {alternatives.map(({ key }) => {
                const [label, url] = guidance[key].source;
                return <td key={key}><a href={url}>{label}</a></td>;
              })}
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
