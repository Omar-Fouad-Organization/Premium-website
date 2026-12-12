/** Public audience figures stay hidden until explicitly approved by the owner. */
export const SHOW_PUBLIC_VISITOR_STATISTICS = false;
const audienceLabels = new Set(['Visitors', 'Qualified Visitors', 'Purchase Intent', 'Engaged Attendees', 'C-Suite Attendance']);
export const publicStatisticVisible = (label: string): boolean => SHOW_PUBLIC_VISITOR_STATISTICS || !audienceLabels.has(label);

/** Only explicit published page content is eligible. Never derive audience figures from registrations. */
export function publishedHighlights(get: (key: string) => string) {
  return [1, 2, 3, 4].map(index => ({
    title: get('highlights.title_' + index).trim(),
    label: get('highlights.label_' + index).trim(),
    sublabel: get('highlights.sublabel_' + index).trim(),
  })).filter(card => card.title && card.label && publicStatisticVisible(card.label)
    && !/visitor|attendee|attendance|زوار|الزائر|حضور/i.test(card.label + ' ' + card.title + ' ' + card.sublabel));
}
