/** Public audience figures stay hidden until explicitly approved by the owner. */
export const SHOW_PUBLIC_VISITOR_STATISTICS = false;
const audienceLabels = new Set(['Visitors', 'Qualified Visitors', 'Purchase Intent', 'Engaged Attendees', 'C-Suite Attendance']);
export const publicStatisticVisible = (label: string): boolean => SHOW_PUBLIC_VISITOR_STATISTICS || !audienceLabels.has(label);
