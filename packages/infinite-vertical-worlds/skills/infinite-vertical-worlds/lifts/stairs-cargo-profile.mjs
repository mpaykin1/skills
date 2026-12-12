// Proposed attachment envelope, not an integrated carrying pose/physics verdict.
// Existing crate body + protruding straps from ../scene.js; mass from voyage.js.
export const stairsCargoProfile = Object.freeze({mass: 55, width: .48, height: .446, depth: .478,
  forward: .35, bottom: .8, clearance: .1});

export function stairsCargoFitsWidth(width, actorRadius, profile = stairsCargoProfile) {
  if (![width, actorRadius, profile.width, profile.height, profile.depth, profile.clearance].every(value => Number.isFinite(value) && value > 0)
    || !Number.isFinite(profile.forward) || profile.forward < 0) throw Error('Invalid stairs cargo envelope');
  const radius = Math.max(actorRadius, Math.hypot(profile.forward + profile.width / 2, profile.depth / 2));
  return 2 * radius + profile.clearance <= width;
}

export function stairsCargoPose(actor, profile = stairsCargoProfile) {
  if (![actor.x, actor.y, actor.z, actor.yaw, profile.forward, profile.bottom].every(Number.isFinite)) throw Error('Invalid carry pose');
  return {x: actor.x + Math.cos(actor.yaw) * profile.forward, y: actor.y + profile.bottom,
    z: actor.z + Math.sin(actor.yaw) * profile.forward, yaw: actor.yaw,
    width: profile.width, height: profile.height, depth: profile.depth};
}
