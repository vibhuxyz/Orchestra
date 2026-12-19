export class RetargetListeners {
  private readonly byTask = new Map<string, Set<() => void>>();

  add(taskId: string, listener: () => void): () => void {
    const listeners = this.byTask.get(taskId) ?? new Set<() => void>();
    listeners.add(listener);
    this.byTask.set(taskId, listeners);
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0 && this.byTask.get(taskId) === listeners) this.byTask.delete(taskId);
    };
  }

  notify(taskId: string): void {
    for (const listener of [...(this.byTask.get(taskId) ?? [])]) listener();
  }
}
