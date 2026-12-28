// Original browser implementation inspired by Primal's native resource architecture.
// Reference: https://github.com/TheGameEngineers/Primal
// Adapter owns resources; callers must release handles.
export class ResourcePool {
  #items = new Map();
  #retired = [];
  acquire(key, factory) {
    let entry = this.#items.get(key);
    if (!entry) {
      entry = { value: factory(), refs: 0 };
      this.#items.set(key, entry);
    }
    entry.refs++;
    let released = false;
    return { value: entry.value, release: () => {
      if (released) return;
      released = true;
      if (--entry.refs === 0) {
        this.#items.delete(key);
        this.#retired.push(entry.value);
      }
    }};
  }
  // WebGPU: supply queue.onSubmittedWorkDone() after final use.
  // WebGL: supply a completion promise backed by a fence.
  async collect(completion) {
    if (!completion || typeof completion.then !== 'function') throw new TypeError('GPU completion promise required');
    const batch = this.#retired.splice(0);
    try { await completion; } catch (error) {
      this.#retired.unshift(...batch); throw error;
    }
    for (const value of batch) {
      if (typeof value.dispose === 'function') value.dispose();
      else if (typeof value.destroy === 'function') value.destroy();
    }
  }
  get liveCount() { return this.#items.size; }
  get retiredCount() { return this.#retired.length; }
}
