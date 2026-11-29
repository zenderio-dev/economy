const matchingMessages = rules => rules.filter(([matches]) => matches).map(([, message]) => message);

export const isUnconfirmed = answer => answer !== 'yes' && answer !== 'no';

export function candidate(key, reasons, limits, unanswered = []) {
  return {
    key,
    reasons: matchingMessages(reasons),
    excluded: matchingMessages(limits),
    pending: matchingMessages(unanswered),
  };
}

export function isEligible(row) {
  return row.excluded.length === 0 && row.pending.length === 0;
}
