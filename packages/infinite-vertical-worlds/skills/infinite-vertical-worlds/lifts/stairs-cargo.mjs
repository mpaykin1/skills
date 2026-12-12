import { stairsCargoProfile, stairsCargoFitsWidth, stairsCargoPose } from './stairs-cargo-profile.mjs';

export const STAIRS_CARGO_TURN_RATE = 6; // radians per second, fixed-step host

// Additive state layer for the retained guided stairs route. This is not a
// capsule solver or an integrated carrying animation. The GPU host must use
// snapshot().pose and honour allowsRouteChange while cargo is held.
export function createStairsCargo(traversal, actor, { cargoTier = actor.tier } = {}) {
  if (!Number.isSafeInteger(cargoTier) || !actor ||
      !['tick', 'pose', 'create', 'tierY'].every(key => typeof traversal?.[key] === 'function') ||
      !stairsCargoFitsWidth(traversal.WIDTH, traversal.R)) {
    throw new Error('Invalid stairs cargo configuration');
  }
  let tier = cargoTier, carried = false, heading = 0;
  const atLanding = () => actor.mode === 'stairs' && Math.abs(actor.s) <= 1e-8 && Math.abs(actor.v) <= 1e-8;
  const assertCarryingRoute = () => {
    if (carried && actor.mode !== 'stairs') throw new Error('Carried stairs cargo cannot change route');
  };
  return Object.freeze({
    load() {
      if (carried || !atLanding() || actor.tier !== tier) return false;
      heading = traversal.pose(actor).yaw;
      carried = true;
      return true;
    },
    unload() {
      if (!carried || !atLanding()) return false;
      tier = actor.tier;
      carried = false;
      return true;
    },
    tick(input, dt, seed = 42) {
      assertCarryingRoute();
      if (actor.mode !== 'stairs') throw new Error('Stairs cargo controller requires stairs route');
      traversal.tick(actor, input, dt, seed);
      if (carried) {
        const target = traversal.pose(actor).yaw;
        const delta = Math.atan2(Math.sin(target - heading), Math.cos(target - heading));
        const limit = STAIRS_CARGO_TURN_RATE * dt;
        heading += Math.max(-limit, Math.min(limit, delta));
      }
    },
    snapshot() {
      assertCarryingRoute();
      const pose = carried ? stairsCargoPose({ ...traversal.pose(actor), yaw: heading }) : {
        // Source lower-link deck extends to X0. Park beside the endpoint, away
        // from the actor, rather than leaving the crate in its collision body.
        x: traversal.X0 - .7, y: traversal.tierY(tier), z: traversal.Z0, yaw: 0,
        width: stairsCargoProfile.width, height: stairsCargoProfile.height, depth: stairsCargoProfile.depth
      };
      return { carried, tier: carried ? null : tier, mass: stairsCargoProfile.mass,
        allowsRouteChange: !carried, pose };
    }
  });
}
