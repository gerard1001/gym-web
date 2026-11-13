export const calendarKeys = {
  all: ['calendar'] as const,
  renewals: (q: object) => [...calendarKeys.all, 'renewals', q] as const,
};
