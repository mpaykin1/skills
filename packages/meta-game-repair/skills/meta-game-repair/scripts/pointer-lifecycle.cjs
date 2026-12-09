'use strict';
// Reference, not a game patch. Caller decides whether a normal pointerup was a tap.
module.exports = function pointerLifecycle({reset, activate}) {
  let owner = null;
  return {
    start(id) {
      if (owner !== null || !Number.isInteger(id)) return false;
      owner = id;
      return true;
    },
    finish(type, id, tap = false) {
      if (!['pointerup', 'pointercancel', 'lostpointercapture'].includes(type)
          || owner === null || owner !== id) return false;
      owner = null; // clear ownership before callbacks (including reentrant lost capture)
      reset();
      if (type === 'pointerup' && tap) activate();
      return true;
    },
  };
};
