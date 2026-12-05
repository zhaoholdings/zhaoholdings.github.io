import { useEffect, useRef } from "react";
import { CuboidCollider, Physics, RigidBody, useRapier, type RapierRigidBody } from "@react-three/rapier";
import { DENSITY, FLOOR_Y, GRAVITY, SLICE_D, SLICE_H, SLICE_W, SLICES, type Bricks } from "./bricks";

/**
 * The physics world, loaded separately once the scene is running. One body per
 * brick plus an invisible floor. It never runs on its own: the scene steps it,
 * and only while a brick is loose.
 */
export default function PhysicsWorld({ bricks, clock }: { bricks: Bricks; clock: () => number }) {
  return (
    <Physics paused timeStep="vary" gravity={[0, -GRAVITY, 0]} colliders={false}>
      <Bodies bricks={bricks} clock={clock} />
    </Physics>
  );
}

function Bodies({ bricks, clock }: { bricks: Bricks; clock: () => number }) {
  const { step, rapier } = useRapier();
  const refs = useRef<(RapierRigidBody | null)[]>([]);

  useEffect(() => {
    bricks.physics = {
      bodies: refs.current,
      step,
      dynamic: rapier.RigidBodyType.Dynamic,
      kinematic: rapier.RigidBodyType.KinematicPositionBased,
    };
    return () => {
      bricks.physics = null;
    };
  }, [bricks, step, rapier]);

  return (
    <>
      <RigidBody type="fixed" position={[0, FLOOR_Y - 0.5, 0]}>
        <CuboidCollider args={[20, 0.5, 20]} friction={0.9} restitution={0.1} />
      </RigidBody>
      {Array.from({ length: SLICES }, (_, i) => (
        <RigidBody
          key={i}
          ref={(b) => {
            refs.current[i] = b;
          }}
          type="kinematicPosition"
          position={[0, -100 - i * 2, 0]}
          linearDamping={0.12}
          angularDamping={0.35}
          ccd
          onCollisionEnter={(e) => bricks.bump(i, e.other.rigidBody, clock())}
        >
          {/* Solid steel-ish: heavy for its size, a little bounce, polished faces that slide. */}
          <CuboidCollider args={[SLICE_W / 2, SLICE_H / 2, SLICE_D / 2]} density={DENSITY} friction={0.28} restitution={0.22} />
        </RigidBody>
      ))}
    </>
  );
}
