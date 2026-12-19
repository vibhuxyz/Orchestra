export class ChosenConfig {
  private sessionId: string | null = null;
  private values: Readonly<Record<string, string>> = {};

  record(sessionId: string, configId: string, value: string): void {
    const kept = sessionId === this.sessionId ? this.values : {};
    this.sessionId = sessionId;
    this.values = { ...kept, [configId]: value };
  }

  valuesFor(sessionId: string | null): Readonly<Record<string, string>> {
    return sessionId !== null && sessionId === this.sessionId ? this.values : {};
  }
}
