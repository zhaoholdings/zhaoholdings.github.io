import {
  Color,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  type Texture,
  type WebGLRenderer,
} from "three";

/**
 * The "room" the chrome reflects. Polished metal has no colour of its own; it
 * shows whatever surrounds it. So we build a tiny dark studio — a few long
 * softbox strips and one faint warm safelight — and bake it into an
 * environment map. No image is downloaded: it's generated on the device.
 */
export function buildEnvironment(renderer: WebGLRenderer): Texture {
  const room = new Scene();
  room.background = new Color(0x000000);
  const plane = new PlaneGeometry(1, 1);

  const strip = (hex: string, power: number, pos: [number, number, number], size: [number, number]) => {
    const mesh = new Mesh(
      plane,
      new MeshBasicMaterial({ color: new Color(hex).multiplyScalar(power), side: DoubleSide }),
    );
    mesh.position.set(...pos);
    mesh.scale.set(size[0], size[1], 1);
    mesh.lookAt(0, 0, 0);
    room.add(mesh);
  };

  // A ring of tall soft panels at uneven brightness all around the horizon.
  // Whichever way a face points, it reflects one of them; as the object or
  // the room turns, bright and dark bands roll across the metal.
  const ring = [1.7, 0.12, 0.8, 0.05, 2.4, 0.15, 0.5, 0.04, 1.1, 0.1, 0.3, 0.06];
  ring.forEach((power, i) => {
    const a = (i / ring.length) * Math.PI * 2;
    strip("#ffffff", power, [Math.sin(a) * 9, 0.5, Math.cos(a) * 9], [3.2, 7]);
  });

  strip("#ffffff", 6, [0, 7, 1], [12, 0.8]); // long key strip overhead: the top edges
  strip("#ffffff", 2.2, [-6, 1, -5], [0.35, 7]); // thin rim, back left
  strip("#ff9455", 1.0, [-8, -2.5, 1], [1.2, 0.6]); // the safelight: warm, low and small, catching edges only

  const pmrem = new PMREMGenerator(renderer);
  const texture = pmrem.fromScene(room, 0.02).texture;
  pmrem.dispose();
  plane.dispose();
  return texture;
}
