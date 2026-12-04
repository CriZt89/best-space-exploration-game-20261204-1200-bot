// The discovery log: every scan hit, landing, upgrade and hazard
// lands here, newest first, so the chart tells its own story.

export class DiscoveryLog {
  constructor() {
    this.entries = [];
  }

  add(title, detail, tone = "found") {
    this.entries.unshift({ title, detail, tone });
    if (this.entries.length > 40) this.entries.length = 40;
  }

  latest(count) {
    return this.entries.slice(0, count);
  }

  get size() {
    return this.entries.length;
  }
}
