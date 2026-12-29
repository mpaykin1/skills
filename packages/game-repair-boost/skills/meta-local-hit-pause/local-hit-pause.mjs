/* META adaptation of the local fighter-stop idea from CodingQuests,
 * godot-game-feel-lab (MIT), d342bf9e51a9823154f7d95545e50aefa61a5fbf.
 * Keep the vendor LICENSE alongside this file when distributing the module.
 * Integer monotonic microseconds, independent actor leases. No world timeScale,
 * global timers or async callbacks; never own the host simulation clock.
 */
export const MAX_PAUSE_US = 200000;
export class LocalHitPause {
  #until = new Map();
  #last = -1;
  #validClock(t) { return Number.isSafeInteger(t) && t >= 0 && t >= this.#last && t <= Number.MAX_SAFE_INTEGER - MAX_PAUSE_US; }
  begin(ids, durationUs, nowUs) {
    if (!Array.isArray(ids) || !ids.length || !Number.isSafeInteger(durationUs) || durationUs <= 0 || durationUs > MAX_PAUSE_US || !this.#validClock(nowUs) || !ids.every(id=>Number.isSafeInteger(id)&&id>0)) return false;
    this.#last = nowUs;
    for (const id of ids) this.#until.set(id, Math.max(this.#until.get(id) ?? 0, nowUs + durationUs));
    return true;
  }
  advance(nowUs) {
    if (!this.#validClock(nowUs)) return false;
    this.#last = nowUs;
    for (const [id, until] of this.#until) if (until <= nowUs) this.#until.delete(id);
    return true;
  }
  frozen(id) { return this.#until.has(id); }
  cancelActor(id) { this.#until.delete(id); }
  clear() { this.#until.clear(); }
  get activeCount() { return this.#until.size; }
}
