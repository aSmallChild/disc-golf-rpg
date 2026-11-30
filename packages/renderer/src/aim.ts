import { elevationAt, type Hole, type Vec2, type Vec3 } from '@dgrpg/course-format';
import { type FlightLeg, flightPoint } from '@dgrpg/sim';
import {
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Float32BufferAttribute,
  Group,
  Line,
  LineDashedMaterial,
  Mesh,
  MeshBasicMaterial,
  RepeatWrapping,
  RingGeometry,
  SphereGeometry,
} from 'three';
import { palette } from './palette.ts';

const LINE_SAMPLES = 40;
/** Metres between stripes in the landing circle, so the pattern keeps its size however far you zoom. */
const STRIPE_SPACING = 1.5;
const STRIPE_PIXELS = 32;

/** Diagonal stripes on a clear background: readable up close even when the rim is out of view. */
const stripeCanvas = (): HTMLCanvasElement => {
  const canvas = document.createElement('canvas');
  canvas.width = STRIPE_PIXELS;
  canvas.height = STRIPE_PIXELS;
  const context = canvas.getContext('2d');
  if (context) {
    context.strokeStyle = '#ffffff';
    context.lineWidth = STRIPE_PIXELS / 5;
    // Three lines make the diagonal tile without a seam.
    [-1, 0, 1].forEach((shift) => {
      context.beginPath();
      context.moveTo(shift * STRIPE_PIXELS, STRIPE_PIXELS);
      context.lineTo(shift * STRIPE_PIXELS + STRIPE_PIXELS, 0);
      context.moveTo((shift + 1) * STRIPE_PIXELS, STRIPE_PIXELS);
      context.lineTo((shift + 1) * STRIPE_PIXELS + STRIPE_PIXELS, 0);
      context.stroke();
    });
  }
  return canvas;
};

let sharedStripes: HTMLCanvasElement | undefined;

/**
 * Where the throw may land: a striped disc with a clear rim. Bigger when the shot is less accurate.
 * The stripes repeat every `STRIPE_SPACING` metres of ground, so zooming in still shows a pattern.
 */
const createLandingCircle = (hole: Hole, target: Vec2, radius: number): Group => {
  sharedStripes ??= stripeCanvas();
  const texture = new CanvasTexture(sharedStripes);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  const repeats = (radius * 2) / STRIPE_SPACING;
  texture.repeat.set(repeats, repeats);
  const colour = palette.target;
  const fill = new Mesh(
    new CircleGeometry(radius, 48),
    new MeshBasicMaterial({
      color: colour,
      map: texture,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  const rim = new Mesh(
    new RingGeometry(Math.max(radius - 0.12, 0), radius, 64),
    new MeshBasicMaterial({ color: colour, transparent: true, opacity: 0.9, depthWrite: false }),
  );
  const group = new Group();
  group.add(fill, rim);
  group.rotation.x = -Math.PI / 2;
  group.position.set(target[0], elevationAt(hole, target) + 0.12, target[1]);
  group.name = 'landing-circle';
  return group;
};
const LIFT = 0.25;

/**
 * Target marker plus a dashed line draped over the terrain from the lie.
 * `fade` bends the line sideways (metres, + = right) the same way the flight curve does.
 * Rebuilt whenever the target changes; it's cheap at this size.
 */
export const createAimGroup = (
  hole: Hole,
  lie: Vec2,
  target: Vec2,
  fade = 0,
  landingRadius?: number,
): Group => {
  const [tx, tz] = target;
  const groundLeg: FlightLeg = {
    from: [lie[0], 0, lie[1]],
    to: [tx, 0, tz],
    apex: 0,
    fade,
    until: 1,
    pace: 'throw',
  };

  const points = Array.from({ length: LINE_SAMPLES + 1 }, (_, index) => {
    const [x, , z] = flightPoint(groundLeg, index / LINE_SAMPLES);
    return [x, elevationAt(hole, [x, z]) + LIFT, z];
  }).flat();
  const lineGeometry = new BufferGeometry();
  lineGeometry.setAttribute('position', new Float32BufferAttribute(points, 3));
  const line = new Line(
    lineGeometry,
    new LineDashedMaterial({
      color: palette.aimLine,
      dashSize: 1.5,
      gapSize: 1,
      transparent: true,
      opacity: 0.8,
    }),
  );
  line.computeLineDistances();

  const ring = new Mesh(
    new RingGeometry(1.2, 1.6, 32),
    new MeshBasicMaterial({ color: palette.target, transparent: true, opacity: 0.85, depthWrite: false }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(tx, elevationAt(hole, target) + 0.08, tz);

  const group = new Group();
  group.add(line, ring);
  if (landingRadius !== undefined) group.add(createLandingCircle(hole, target, landingRadius));
  group.name = 'aim';
  return group;
};

/**
 * A small dot on the exact point a Big Brained Putt is aimed at. Drawn on top
 * of everything so the chains don't hide it.
 */
export const createZoneMarker = (point: Vec3): Mesh => {
  const marker = new Mesh(
    new SphereGeometry(0.045, 12, 8),
    new MeshBasicMaterial({ color: palette.target, transparent: true, opacity: 0.9, depthTest: false }),
  );
  marker.position.set(...point);
  marker.renderOrder = 10;
  marker.name = 'zone-marker';
  return marker;
};
