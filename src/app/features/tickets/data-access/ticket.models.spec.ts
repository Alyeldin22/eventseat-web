import { ticket } from '../../../../testing/ticket-fixtures';
import { groupByEvent } from './ticket.models';

describe('groupByEvent', () => {
  it('groups tickets by event and keeps the API order', () => {
    const later = { ...ticket().event, id: 'e2', title: 'Oud Evening' };
    const groups = groupByEvent([
      ticket({ id: 't1' }),
      ticket({ id: 't2' }),
      ticket({ id: 't3', event: later }),
    ]);

    expect(groups.map((g) => [g.eventId, g.tickets.map((t) => t.id)])).toEqual([
      ['e1', ['t1', 't2']],
      ['e2', ['t3']],
    ]);
    expect(groups[1]).toEqual(jasmine.objectContaining({ title: 'Oud Evening', city: 'Cairo' }));
  });

  it('returns no groups for no tickets', () => {
    expect(groupByEvent([])).toEqual([]);
  });
});
