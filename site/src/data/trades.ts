// The six kinds of business a visitor can open on the empty lot: how the shop looks, and the small system waiting on
// its counter. Items, prices and customers here are samples.
export const KINDS = { shop: 'KEDAI', cafe: 'KEDAI KOPI', clinic: 'KLINIK', salon: 'SALON', workshop: 'BENGKEL', office: 'PEJABAT' } as const;
export type Kind = keyof typeof KINDS;
/** `deep` is the accent, dark enough for white text on screens. */
export const LOOK: Record<Kind, { wall: string; trim: string; accent: string; ink: string; deep: string }> = {
  shop: { wall: '#ffd166', trim: '#fffaf0', accent: '#1668c7', ink: '#fff', deep: '#125aae' }, cafe: { wall: '#e9b384', trim: '#fff6e6', accent: '#4a2c1a', ink: '#ffe9c9', deep: '#4a2c1a' },
  clinic: { wall: '#d6f0ea', trim: '#ffffff', accent: '#0e9f6e', ink: '#fff', deep: '#08704c' }, salon: { wall: '#f7b6d2', trim: '#fff5fa', accent: '#3d1b4d', ink: '#ffd7ec', deep: '#3d1b4d' },
  workshop: { wall: '#9fb6c4', trim: '#f5f7f8', accent: '#e5480d', ink: '#fff', deep: '#b83707' }, office: { wall: '#c9c5f1', trim: '#ffffff', accent: '#2b2a63', ink: '#fff', deep: '#2b2a63' },
};

export interface Trade {
  ask: string; send: string; board: string; none: string; mark: string; first: number; many?: boolean;
  items: [string, number?][]; times?: string[];
  /** What the owner presses, and what the customer reads after it. `sent` is what they read before anyone has. */
  sent: string; steps: [string, string][];
  /** Already waiting when the visitor walks in: who, which items, which time. */
  waiting: [string, number[], string?][]; before: [number, number]; say: { pick: string; press: string };
}
export const TRADES: Record<Kind, Trade> = {
  cafe: { ask: 'What would you like?', send: 'Send order', board: 'Orders', none: 'No orders waiting', mark: 'A', first: 12, many: true, items: [['Teh tarik', 2.5], ['Kopi O', 2], ['Nasi lemak', 4.5], ['Roti bakar', 3]], sent: 'Sent to the counter', steps: [['Start making', 'Being made'], ['Ready', 'Ready to collect'], ['Collected', 'Collected']], waiting: [['Table 4', [0, 0, 2]], ['Table 1', [1, 3]]], before: [11, 86.5], say: { pick: 'Order something on this phone.', press: 'Press “Start making”.' } },
  shop: { ask: 'What are you buying?', send: 'Send order', board: 'Orders', none: 'No orders waiting', mark: 'B', first: 31, many: true, items: [['Gift box', 35], ['T-shirt', 29], ['Tote bag', 18], ['Mug', 15]], sent: 'Sent to the shop', steps: [['Pack it', 'Being packed'], ['Ready', 'Ready to collect'], ['Handed over', 'Collected']], waiting: [['Mei Ling', [1, 2]], ['Arun', [0]]], before: [7, 214], say: { pick: 'Buy something on this phone.', press: 'Press “Pack it”.' } },
  clinic: { ask: 'What brings you in?', send: 'Take a number', board: 'Queue', none: 'Nobody waiting', mark: 'C', first: 14, items: [['See a doctor'], ['Vaccination'], ['Blood test'], ['Collect medicine']], sent: 'Waiting for your turn', steps: [['Call in', 'Your turn. Room 1'], ['Finish', 'All done']], waiting: [['Patient', [0]], ['Patient', [3]]], before: [13, 0], say: { pick: 'Take a number on this phone.', press: 'Press “Call in”.' } },
  salon: { ask: 'What are we doing today?', send: 'Book it', board: 'Bookings', none: 'No bookings waiting', mark: 'S', first: 8, items: [['Haircut', 25], ['Wash and blow', 20], ['Hair colour', 120], ['Treatment', 80]], times: ['11:00', '12:30', '2:00', '3:30', '5:00'], sent: 'Waiting for the salon', steps: [['Confirm', 'Confirmed'], ['Start', 'In the chair'], ['Finish', 'Done']], waiting: [['Farah', [2], '11:00'], ['Divya', [0], '2:00']], before: [5, 190], say: { pick: 'Book something on this phone.', press: 'Press “Confirm”.' } },
  workshop: { ask: 'What does the car need?', send: 'Book it', board: 'Jobs', none: 'No jobs waiting', mark: 'W', first: 22, items: [['Oil change', 90], ['Brake check', 40], ['Aircond service', 120], ['Full service', 280]], times: ['9:00', '10:30', '12:00', '2:30', '4:00'], sent: 'Booked', steps: [['Car is in', 'Being repaired'], ['Ready', 'Ready to collect'], ['Collected', 'Collected']], waiting: [['Kumar', [3], '9:00'], ['Hafiz', [0], '12:00']], before: [4, 530], say: { pick: 'Book a repair on this phone.', press: 'Press “Car is in”.' } },
  office: { ask: 'What do you need?', send: 'Ask for this time', board: 'Appointments', none: 'No requests waiting', mark: 'P', first: 6, items: [['First meeting'], ['Site visit'], ['Quotation'], ['Sign documents']], times: ['9:30', '11:00', '2:00', '3:30', '4:30'], sent: 'Waiting for an answer', steps: [['Accept', 'Accepted. See you then'], ['Done', 'Meeting finished']], waiting: [['Wong', [2], '9:30'], ['Aida', [0], '2:00']], before: [3, 0], say: { pick: 'Ask for a meeting on this phone.', press: 'Press “Accept”.' } },
};
