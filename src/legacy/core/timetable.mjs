// Existing unlabelled courses are shared by both periods.
export function coursePeriod(course) {
  if (['Q1','Q2','all'].includes(course.period)) return course.period;
  return String(course.title||'').match(/\bQ([12])\b/i)?.[0].toUpperCase() || 'all';
}
export function timetablePeriod(state) { return state.settings?.timetablePeriod === 'Q1' ? 'Q1' : 'Q2'; }
export function activeTimetable(state) {
  const period=timetablePeriod(state);
  return (state.timetable||[]).filter(course=>coursePeriod(course)==='all'||coursePeriod(course)===period);
}
