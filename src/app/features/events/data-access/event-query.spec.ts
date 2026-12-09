import { EVENTS_PAGE_SIZE, paramsFromQuery, queryFromParams } from './event-query';

describe('event list query params', () => {
  it('applies defaults for an empty URL', () => {
    expect(queryFromParams({})).toEqual({
      categories: [],
      sort: 'date',
      page: 1,
      limit: EVENTS_PAGE_SIZE,
    });
  });

  it('parses and cleans user-editable values', () => {
    expect(
      queryFromParams({
        q: '  jazz ',
        category: 'CONCERT,OPERA,COMEDY,CONCERT',
        city: ' Cairo ',
        sort: '-price',
        page: '3',
      }),
    ).toEqual({
      q: 'jazz',
      city: 'Cairo',
      categories: ['CONCERT', 'COMEDY'],
      sort: '-price',
      page: 3,
      limit: EVENTS_PAGE_SIZE,
    });
  });

  it('falls back for invalid sort and page values', () => {
    const query = queryFromParams({ sort: 'random', page: '-2', q: '   ' });
    expect(query.sort).toBe('date');
    expect(query.page).toBe(1);
    expect(query.q).toBeUndefined();
    expect(queryFromParams({ page: '1.5' }).page).toBe(1);
  });

  it('removes defaults from the URL', () => {
    expect(paramsFromQuery({ categories: [], sort: 'date', page: 1 })).toEqual({
      q: null,
      category: null,
      city: null,
      sort: null,
      page: null,
    });
    expect(
      paramsFromQuery({ q: 'rock', categories: ['CONCERT', 'FESTIVAL'], sort: 'price', page: 2 }),
    ).toEqual({ q: 'rock', category: 'CONCERT,FESTIVAL', city: null, sort: 'price', page: 2 });
  });

  it('round-trips', () => {
    const query = queryFromParams({ q: 'derby', category: 'SPORTS', sort: 'newest', page: '2' });
    const params = paramsFromQuery(query);
    expect(queryFromParams({ ...params, page: params['page'] } as never)).toEqual(query);
  });
});
