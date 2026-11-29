import assert from 'node:assert/strict';
import { test } from 'vitest';
import { isEligible, rank as rankForms } from '../src/domain/selection.mjs';
import { calculate, buildExample, compareFinances } from '../src/domain/economics.mjs';
import { guidance } from '../src/domain/guidance.mjs';

const base = {
  owners: '5', risk: 'yes', voting: 'equal', activity: 'production',
  scale: 'small', capitalAmount: '10000',
  funding: 'none', workingMembers: '4',
};

const rank = changes => rankForms({ ...base, ...changes });

test('подбирает форму в основных ветках', () => {
  assert.equal(rank({ purpose: 'business', owners: '1', activity: 'trade' })[0].key, 'ip');
  assert.equal(rank({ purpose: 'business' })[0].key, 'coop');
  assert.equal(rank({ purpose: 'business', activity: 'farming', workingMembers: '5' })[0].key, 'farm');
  assert.equal(rank({ purpose: 'social', socialGoal: 'services', membership: 'no', fundingSource: 'services' })[0].key, 'ano');
  assert.equal(rank({ purpose: 'social', socialGoal: 'charity', membership: 'no', fundingSource: 'donations' })[0].key, 'fund');
  assert.equal(rank({ purpose: 'propertyGoal', sharedGoal: 'property', membership: 'yes', propertyRights: 'yes' })[0].key, 'property');
});

test('применяет ограничения до оценки и финансового сравнения', () => {
  const answers = { ...base, purpose: 'business', funding: 'public', capitalAmount: '100000', publicBoard: 'yes' };
  const ranking = rankForms(answers);
  assert.equal(ranking[0].key, 'pao');
  assert.ok(ranking.find(row => row.key === 'llc').excluded.length);
  assert.ok(ranking.find(row => row.key === 'ip').excluded.length);
  assert.deepEqual(compareFinances(answers, ranking).rows.map(row => row.name), ['ПАО']);
  assert.ok(rank({ purpose: 'business', funding: 'public' }).every(row => row.excluded.length));
});

test('отличает препятствие ПАО от неподтверждённого состава органа управления', () => {
  const answers = { ...base, purpose: 'business', funding: 'public', capitalAmount: '100000' };
  const unknown = { ...answers, publicBoard: 'unknown' };
  const ranking = rankForms(unknown);
  assert.equal(ranking[0].key, 'pao');
  assert.match(ranking[0].pending[0], /коллегиальный орган/);
  assert.ok(ranking.every(row => !isEligible(row)));
  assert.deepEqual(compareFinances(unknown, ranking).rows, []);
  const [blocked] = rankForms({ ...answers, publicBoard: 'no' }).filter(row => row.key === 'pao');
  assert.match(blocked.excluded[0], /пяти/);
});

test('не подменяет неопределённый план инвестиций выбранной формой', () => {
  for (const activity of ['production', 'farming']) {
    const rows = rank({ purpose: 'business', activity, funding: 'unknown' });
    assert.ok(rows.every(row => !isEligible(row)));
    assert.match(rows[0].pending.join(' '), /инвесторам права совладельцев или акции/);
  }
});

test('финансовая модель воспроизводит контрольный расчёт', () => {
  const { plan, profiles } = buildExample(base);
  assert.equal(calculate(plan, profiles[0]).net, 8_800); // includes the same labour budget and social reserve for all forms
});

test('при изменении спроса пересчитывает продажи и расходы, сохраняя порог безубыточности', () => {
  const answers = { ...base, purpose: 'business', activity: 'trade', owners: '1' };
  const options = rankForms(answers);
  const planned = compareFinances(answers, options);
  const lower = compareFinances(answers, options, 'lower');
  assert.equal(planned.rows[0].net, 5_340);
  assert.equal(lower.plan.units, 96);
  assert.equal(lower.rows[0].revenue, 172_800);
  assert.equal(lower.rows[0].net, -10_068);
  assert.equal(lower.rows[0].breakEven, 112);
});

test('не считает пустой капитал нулевым и отделяет масштаб примера от условий выбора', () => {
  const empty = rank({ purpose: 'business', owners: '1', capitalAmount: '' });
  assert.equal(empty.find(isEligible)?.key, 'ip');
  assert.match(empty.find(row => row.key === 'llc').pending[0], /капитал/);
  const zero = rank({ purpose: 'business', owners: '2', capitalAmount: '0' });
  assert.ok(zero.every(row => row.excluded.length));
  const limits = rows => rows.map(({key, excluded, pending}) => ({key, excluded, pending})).sort((a,b) => a.key.localeCompare(b.key));
  assert.deepEqual(limits(rank({ purpose: 'business' })), limits(rank({ purpose: 'business', activity: 'service', scale: 'large' })));
});

test('исключает КФХ и производственный кооператив, когда нужны акции', () => {
  const rows = rank({ purpose: 'business', activity: 'farming', funding: 'shares' });
  assert.equal(rows[0].key, 'jsc');
  for (const key of ['farm', 'coop']) {
    assert.ok(rows.find(row => row.key === key).excluded.some(reason => /акци/i.test(reason)));
  }
});

test('требует подтвердить состав учредителей общественного объединения', () => {
  const answers = { purpose: 'social', socialGoal: 'movement', membership: 'yes', fundingSource: 'fees', founderType: 'mixed' };
  assert.ok(rank({ ...answers, owners: '3' }).find(row => row.key === 'publicorg').excluded.length);
  const fourFounders = { ...answers, owners: '4' };
  assert.ok(rank(fourFounders).some(row => row.key === 'publicorg' && row.pending.length));
  assert.ok(rank({ ...fourFounders, publicFoundersFit: 'no' }).every(row => !isEligible(row)));
  assert.equal(rank({ ...fourFounders, publicFoundersFit: 'yes' }).find(isEligible)?.key, 'publicorg');
});

test('учитывает число участников и подтверждение условий для общего имущества и закупок', () => {
  const property = { purpose: 'propertyGoal', sharedGoal: 'property', membership: 'yes', propertyRights: 'yes' };
  assert.ok(rank({ ...property, owners: '1' }).every(row => !isEligible(row)));
  const [unknown] = rank({ ...property, owners: '2', propertyRights: 'unknown' });
  assert.equal(unknown.key, 'property');
  assert.match(unknown.pending[0], /права/);

  const consumer = { purpose: 'propertyGoal', sharedGoal: 'needs', membership: 'yes' };
  assert.ok(rank({ ...consumer, owners: '1' }).every(row => !isEligible(row)));
  assert.ok(rank({ ...consumer, owners: '5' })[0].pending.length);
  const society = { ...consumer, consumerType: 'society' };
  assert.ok(rank({ ...society, owners: '5', consumerIndividuals: '2' }).find(row => row.key === 'consumer').pending.length);
  assert.ok(rank({ ...society, owners: '5', consumerIndividuals: '2', consumerOrganizations: '2' }).find(row => row.key === 'consumer').pending.length);
  assert.equal(rank({ ...society, owners: '5', consumerIndividuals: '5', consumerOrganizations: '0' }).find(isEligible)?.key, 'consumer');
  assert.equal(rank({ ...society, owners: '3', consumerIndividuals: '0', consumerOrganizations: '3' }).find(isEligible)?.key, 'consumer');
  assert.ok(rank({ ...society, owners: '4', consumerIndividuals: '3', consumerOrganizations: '1' }).every(row => !isEligible(row)));
});

test('не рекомендует кооператив с голосованием по паям и КФХ без сельхоздеятельности', () => {
  const cooperative = { purpose: 'business', capitalAmount: '0', voting: 'capital' };
  const rows = rank(cooperative);
  assert.ok(rows.every(row => !isEligible(row)));
  assert.match(rows.find(row => row.key === 'coop').excluded[0], /один голос/);
  const uncertainCoop = rank({ ...cooperative, voting: 'equal', workingMembers: '' })[0];
  assert.equal(uncertainCoop.key, 'coop');
  assert.match(uncertainCoop.pending[0], /лично работающих/);
  assert.ok(rank({ ...cooperative, voting: 'equal', workingMembers: '3' }).every(row => !isEligible(row)));
  assert.equal(rank({ ...cooperative, voting: 'equal', workingMembers: '4' }).find(isEligible)?.key, 'coop');

  const commerce = { purpose: 'business', activity: 'trade', owners: '2' };
  assert.deepEqual(rank(commerce).map(row => row.key).sort(), ['ip', 'jsc', 'llc']);
  const agriculture = { ...commerce, activity: 'farming' };
  assert.ok(rank({ ...agriculture, workingMembers: '1' }).find(row => row.key === 'farm').excluded.length);
  assert.ok(rank({ ...agriculture, workingMembers: '' }).find(row => row.key === 'farm').pending.length);
  assert.equal(rank({ ...agriculture, workingMembers: '2' }).find(isEligible)?.key, 'farm');
});

test('карточки обычных форм содержат следующие шаги и источник', () => {
  for (const key of ['ip', 'llc', 'jsc', 'pao', 'coop', 'farm', 'ano', 'fund', 'association', 'publicorg', 'movement', 'institution', 'property', 'consumer']) {
    assert.ok(guidance[key].steps.length >= 3, key);
    assert.ok(guidance[key].source[1].startsWith('https://'), key);
  }
});

test('проверяет состав учредителей и ограничения по цели', () => {
  assert.ok(rank({ purpose: 'social', socialGoal: 'interests', membership: 'yes', fundingSource: 'fees', owners: '1' })
    .find(row => row.key === 'association').excluded.length);
  assert.ok(rank({ purpose: 'social', socialGoal: 'services', membership: 'no', fundingSource: 'owner', owners: '2' })
    .find(row => row.key === 'institution').excluded.length);
  assert.ok(rank({ purpose: 'social', socialGoal: 'movement', membership: 'yes', fundingSource: 'fees', owners: '2' })
    .find(row => row.key === 'publicorg').excluded.length);
  assert.ok(rank({ purpose: 'social', socialGoal: 'services', membership: 'no', fundingSource: 'services', distribution: 'yes' })
    .every(row => row.excluded.length));
  assert.ok(rank({ purpose: 'propertyGoal', sharedGoal: 'property', membership: 'yes', propertyRights: 'no' })
    .every(row => row.excluded.length));
});

test('допускает к сравнению только НКО с подходящим назначением', () => {
  const allowed = {
    services: ['ano', 'institution'],
    charity: ['fund'],
    interests: ['association'],
    movement: ['publicorg', 'movement'],
  };

  for (const [socialGoal, keys] of Object.entries(allowed)) {
    for (const membership of ['yes', 'no']) {
      for (const fundingSource of ['fees', 'services', 'donations', 'owner']) {
        for (const owners of ['1', '2', '3', '5']) {
          for (const distribution of ['yes', 'no']) {
            const rows = rank({ purpose: 'social', socialGoal, membership, fundingSource, owners, distribution });
            assert.ok(rows.filter(isEligible).every(row => keys.includes(row.key)), socialGoal);
          }
        }
      }
    }
  }
});

test('различает участие инвесторов, непубличные и публичные акции', () => {
  const answers = { purpose: 'business', owners: '2' };
  assert.deepEqual(rank({ ...answers, funding: 'partners' }).filter(isEligible).map(row => row.key), ['llc', 'jsc']);
  assert.deepEqual(rank({ ...answers, funding: 'shares' }).filter(isEligible).map(row => row.key), ['jsc']);
  assert.deepEqual(rank({ ...answers, funding: 'public', capitalAmount: '100000', publicBoard: 'yes' }).filter(isEligible).map(row => row.key), ['pao']);
});
