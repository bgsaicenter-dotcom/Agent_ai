import type { ConnectorRealtimeEvent } from '../types/connector';

export class ConnectorRealtimeProcessor {
  private seenIds = new Set<string>();
  private seenQueue: string[] = [];
  private lastSeqByAccount = new Map<string, number>();
  private readonly maxSeen = 500;

  accept(event: ConnectorRealtimeEvent): boolean {
    if (!event.eventId || this.seenIds.has(event.eventId)) return false;
    const prevSeq = this.lastSeqByAccount.get(event.accountId) ?? -1;
    if (event.seq <= prevSeq) return false;

    this.seenIds.add(event.eventId);
    this.seenQueue.push(event.eventId);
    this.lastSeqByAccount.set(event.accountId, event.seq);

    if (this.seenQueue.length > this.maxSeen) {
      const oldest = this.seenQueue.shift();
      if (oldest) this.seenIds.delete(oldest);
    }
    return true;
  }

  reset(): void {
    this.seenIds.clear();
    this.seenQueue = [];
    this.lastSeqByAccount.clear();
  }
}
