import {
  EVENT_CATEGORIES,
  EVENT_SORTS,
  type EventCategory,
  type EventListQuery,
  type EventSort,
} from './event.models';

export const EVENTS_PAGE_SIZE = 12;
const DEFAULT_SORT: EventSort = 'date';

/** Raw `?q=&category=&city=&sort=&page=` values as the router hands them over. */
export interface EventListParams {
  q?: string | null;
  category?: string | null;
  city?: string | null;
  sort?: string | null;
  page?: string | number | null;
}

const isCategory = (value: string): value is EventCategory =>
  (EVENT_CATEGORIES as readonly string[]).includes(value);
const isSort = (value: string): value is EventSort =>
  (EVENT_SORTS as readonly string[]).includes(value);

/**
 * URL → query. The URL is user-editable, so anything unknown is dropped
 * rather than sent to the API to fail validation.
 */
export function queryFromParams(
  params: EventListParams,
): Required<Pick<EventListQuery, 'categories' | 'sort' | 'page' | 'limit'>> &
  Pick<EventListQuery, 'q' | 'city'> {
  const q = params.q?.trim() || undefined;
  const city = params.city?.trim() || undefined;
  const categories = [
    ...new Set(
      (params.category ?? '')
        .split(',')
        .map((c) => c.trim())
        .filter(isCategory),
    ),
  ];
  const sort = params.sort && isSort(params.sort) ? params.sort : DEFAULT_SORT;
  const page = Number(params.page);
  return {
    ...(q ? { q } : {}),
    ...(city ? { city } : {}),
    categories,
    sort,
    page: Number.isInteger(page) && page > 0 ? page : 1,
    limit: EVENTS_PAGE_SIZE,
  };
}

/**
 * Query → URL params for `router.navigate`. Defaults become `null` so they
 * disappear from the URL and every result list has one canonical address.
 */
export function paramsFromQuery(query: EventListQuery): Record<string, string | number | null> {
  return {
    q: query.q?.trim() || null,
    category: query.categories?.length ? query.categories.join(',') : null,
    city: query.city?.trim() || null,
    sort: query.sort && query.sort !== DEFAULT_SORT ? query.sort : null,
    page: query.page && query.page > 1 ? query.page : null,
  };
}
