/** Camera session for Android (WebXR): scan a wall, choose the spot, hang the painting. */
import {
  BufferGeometry, DirectionalLight, Group, HemisphereLight, Line, LineBasicMaterial, LineLoop, Matrix4,
  PerspectiveCamera, Scene, Vector3, WebGLRenderer,
} from 'three';
import { aimAt, Hint, Vec, WallScan } from './wallScan';

export interface ScanState { phase: 'scan' | 'choose' | 'placed'; hint: Hint | 'aim'; progress: number; distance: number }

export interface ScanHandle { place: () => void; move: () => void; rescan: () => void; end: () => void }

export const canScanWalls = async (): Promise<boolean> => {
  try { return !!(await (navigator as any).xr?.isSessionSupported('immersive-ar')); } catch { return false; }
};

const outline = (w: number, h: number) => {
  const x = w / 2, y = h / 2;
  const line = new LineLoop(
    new BufferGeometry().setFromPoints([new Vector3(-x, -y, 0), new Vector3(x, -y, 0), new Vector3(x, y, 0), new Vector3(-x, y, 0)]),
    new LineBasicMaterial({ color: '#FF8A3D' }),
  );
  const cross = new Line(new BufferGeometry().setFromPoints([new Vector3(-0.04, 0, 0), new Vector3(0.04, 0, 0)]), new LineBasicMaterial({ color: '#D4A017' }));
  const up = cross.clone();
  up.rotation.z = Math.PI / 2;
  const g = new Group();
  g.add(line, cross, up);
  return g;
};

/** Must be called straight from a tap. `overlay` is the HTML shown on top of the camera. */
export async function startWallScan(opts: {
  art: Group; widthM: number; heightM: number; backM: number; overlay: HTMLElement;
  onState: (s: ScanState) => void; onEnd: () => void;
}): Promise<ScanHandle> {
  const session = await (navigator as any).xr.requestSession('immersive-ar', {
    requiredFeatures: ['hit-test', 'dom-overlay'],
    optionalFeatures: ['anchors'],
    domOverlay: { root: opts.overlay },
  });

  const renderer = new WebGLRenderer({ alpha: true, antialias: true });
  renderer.xr.enabled = true;
  renderer.xr.setReferenceSpaceType('local');
  await renderer.xr.setSession(session);

  const scene = new Scene();
  scene.add(new HemisphereLight('#ffffff', '#8a7a68', 2.4));
  const sun = new DirectionalLight('#fff4e0', 0.8);
  sun.position.set(0.5, 2, 1.5);
  scene.add(sun);
  const camera = new PerspectiveCamera();

  const painting = opts.art.clone();
  painting.visible = false;
  const guide = outline(opts.widthM, opts.heightM);
  guide.visible = false;
  scene.add(painting, guide);

  const viewerSpace = await session.requestReferenceSpace('viewer');
  const source = await session.requestHitTestSource({ space: viewerSpace });
  const scan = new WallScan();
  let placed = false;
  let anchor: any = null;
  let lastHit: any = null;
  let spot: Vector3 | null = null;
  let sent = '';
  let wantAnchor: Vector3 | null = null;

  const m = new Matrix4(), camPos = new Vector3(), camDir = new Vector3(), pos = new Vector3(), n = new Vector3();
  const vec = (v: Vector3): Vec => [v.x, v.y, v.z];

  /** flat against the wall and level with gravity */
  const hang = (object: Group, at: Vector3, normal: Vector3, lift: number) => {
    const z = normal.clone().setY(0).normalize();
    const y = new Vector3(0, 1, 0);
    const x = new Vector3().crossVectors(y, z);
    object.quaternion.setFromRotationMatrix(m.makeBasis(x, y, z));
    object.position.copy(at).addScaledVector(z, lift);
  };

  const report = (s: ScanState) => {
    const key = `${s.phase}|${s.hint}|${Math.round(s.progress * 50)}|${s.distance.toFixed(1)}`;
    if (key !== sent) { sent = key; opts.onState(s); }
  };

  renderer.setAnimationLoop((_: number, frame: any) => {
    if (!frame) return;
    const space = renderer.xr.getReferenceSpace()!;
    const pose = frame.getViewerPose(space);
    if (!pose) return;
    m.fromArray(pose.transform.matrix);
    camPos.setFromMatrixPosition(m);
    camDir.set(0, 0, -1).transformDirection(m);

    if (wantAnchor && frame.createAnchor) {
      // an anchor keeps the painting still; without support it stays where it was put
      const at = wantAnchor;
      const Transform = (window as any).XRRigidTransform;
      frame.createAnchor(new Transform({ x: at.x, y: at.y, z: at.z }), space)
        .then((a: any) => { if (placed && !anchor) anchor = a; else a.delete(); }).catch(() => {});
    }
    wantAnchor = null;

    if (placed) {
      // follow the anchor as the phone refines its map of the room
      const a = anchor && frame.trackedAnchors?.has(anchor) && frame.getPose(anchor.anchorSpace, space);
      if (a && painting.userData.offset) painting.position.set(a.transform.position.x, a.transform.position.y, a.transform.position.z).add(painting.userData.offset);
      report({ phase: 'placed', hint: 'ready', progress: 1, distance: camPos.distanceTo(painting.position) });
    } else if (!scan.wall) {
      lastHit = frame.getHitTestResults(source)[0] || null;
      let hit = null;
      const hp = lastHit?.getPose(space);
      if (hp) {
        m.fromArray(hp.transform.matrix);
        pos.setFromMatrixPosition(m);
        n.set(m.elements[4], m.elements[5], m.elements[6]).normalize(); // hit pose +Y = surface normal
        if (n.dot(camPos.clone().sub(pos)) < 0) n.negate();
        hit = { point: vec(pos), normal: vec(n) };
      }
      const hint = scan.update(hit, vec(camPos));
      report({ phase: scan.wall ? 'choose' : 'scan', hint, progress: scan.progress, distance: hit ? camPos.distanceTo(pos) : 0 });
    } else {
      const at = aimAt(scan.wall, vec(camPos), vec(camDir));
      spot = at ? new Vector3(...at) : null;
      guide.visible = !!spot;
      if (spot) hang(guide, spot, new Vector3(...scan.wall.normal), 0.005);
      report({ phase: 'choose', hint: spot ? 'ready' : 'aim', progress: 1, distance: spot ? camPos.distanceTo(spot) : 0 });
    }
    renderer.render(scene, camera);
  });

  const drop = () => { wantAnchor = null; try { anchor?.delete(); } catch { /* already gone */ } anchor = null; };

  session.addEventListener('end', () => {
    renderer.setAnimationLoop(null);
    source.cancel?.();
    renderer.dispose();
    opts.onEnd();
  });

  return {
    place: () => {
      if (!scan.wall || !spot) return;
      const normal = new Vector3(...scan.wall.normal);
      hang(painting, spot, normal, opts.backM);
      painting.userData.offset = normal.clone().multiplyScalar(opts.backM);
      painting.visible = true;
      guide.visible = false;
      placed = true;
      lastHit = null;
      wantAnchor = spot.clone(); // anchors can only be created inside a camera frame
    },
    move: () => { drop(); placed = false; painting.visible = false; },
    rescan: () => { drop(); placed = false; painting.visible = false; guide.visible = false; scan.reset(); },
    end: () => { session.end().catch(() => {}); },
  };
}
