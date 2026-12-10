/**
 * Deleting body data: ask, confirm, then send once. Pure, so the order can be tested without React.
 * idle -> confirming (ask) -> deleting (confirm) -> done (succeeded) or back to confirming (failed); cancel returns to idle.
 */
export type DeletionPhase = 'idle' | 'confirming' | 'deleting' | 'done';
export type DeletionEvent = 'ask' | 'cancel' | 'confirm' | 'succeeded' | 'failed';

export function deletionAfter(phase: DeletionPhase, event: DeletionEvent): DeletionPhase {
  switch (event) {
    case 'ask': return phase === 'idle' || phase === 'done' ? 'confirming' : phase;
    case 'cancel': return phase === 'confirming' ? 'idle' : phase;
    case 'confirm': return phase === 'confirming' ? 'deleting' : phase;
    case 'succeeded': return phase === 'deleting' ? 'done' : phase;
    case 'failed': return phase === 'deleting' ? 'confirming' : phase;
  }
}

/** The request is sent only from the confirmation card, and only while nothing is in flight. */
export const mayDelete = (phase: DeletionPhase) => phase === 'confirming';
