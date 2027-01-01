import { BoxGeometry, Color, Group, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, Texture } from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { USDZExporter } from 'three/examples/jsm/exporters/USDZExporter.js';
import { findPainting, flatten, loadImage, Quad, FULL } from './artwork';

const DEPTH = 0.03; // canvas thickness in metres
const FRAME = 0.025;
const MAX_PX = 2048;

/** Frame colour named in the finish label. Unframed finishes return null. */
export const frameColor = (finish = ''): string | null => {
  if (!/frame|إطار|اطار|cadre/i.test(finish) || /without|بدون|بلا|sans/i.test(finish)) return null;
  if (/gold|ذهب|doré/i.test(finish)) return '#B8890F';
  if (/white|أبيض|ابيض|blanc/i.test(finish)) return '#F2EFE8';
  if (/wood|خشب|bois/i.test(finish)) return '#7A4A24';
  return '#111111';
};

export interface ArtModel {
  url: string;
  /** iPhone file, anchored to vertical surfaces */
  usdz: Blob;
  /** the 3D painting itself, for the Android wall scanner */
  art: Group;
  /** distance from its centre to its back face, metres */
  backM: number;
  widthCm: number;
  heightCm: number;
  /** what was cut out of the photo, and a small picture of it */
  quad: Quad;
  preview: string;
}

/**
 * Quick Look turns content anchored to a wall by 90 degrees, so the painting is exported lying
 * on its back (rotated -90 about X) with its back face on the anchor plane.
 */
async function wallUsdz(art: Group): Promise<Blob> {
  const painting = art.clone();
  painting.position.z = DEPTH / 2;
  const anchor = new Group();
  anchor.rotation.x = -Math.PI / 2;
  anchor.add(painting);
  const root = new Group();
  root.add(anchor);
  root.updateMatrixWorld(true);
  const data = await new USDZExporter().parseAsync(root, {
    quickLookCompatible: true,
    includeAnchoringProperties: true,
    ar: { anchoring: { type: 'plane' }, planeAnchoring: { alignment: 'vertical' } },
    maxTextureSize: MAX_PX,
  });
  return new Blob([data as unknown as BlobPart], { type: 'model/vnd.usdz+zip' });
}

/**
 * Builds the painting as a 3D object in real metres (glTF units), so AR shows it at true size.
 * The listed size is the outer size; a frame sits inside it.
 */
export async function buildArt(
  image: string,
  size: { w: number; h: number },
  finish?: string,
  opts: { quad?: Quad | null; sizes?: { w: number; h: number }[] } = {},
): Promise<ArtModel> {
  const img = await loadImage(image);
  // only the painting goes on the wall: saved corners first, otherwise look for it in the photo
  const quad = opts.quad || findPainting(img, opts.sizes?.length ? opts.sizes : [size]) || FULL;
  const picture = flatten(img, quad, MAX_PX);
  // match the listed size to the artwork's orientation
  const landscape = picture.width > picture.height * 1.02;
  const widthCm = landscape ? Math.max(size.w, size.h) : Math.min(size.w, size.h);
  const heightCm = landscape ? Math.min(size.w, size.h) : Math.max(size.w, size.h);
  const w = widthCm / 100, h = heightCm / 100;
  const frame = frameColor(finish);
  const inner = { w: w - (frame ? FRAME * 2 : 0), h: h - (frame ? FRAME * 2 : 0) };

  // crop like a print would (cover), keeping as much resolution as the source has
  const aspect = inner.w / inner.h;
  let sw = picture.width, sh = picture.height;
  if (sw / sh > aspect) sw = sh * aspect; else sh = sw / aspect;
  const scale = Math.min(1, MAX_PX / Math.max(sw, sh));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(sw * scale);
  canvas.height = Math.round(sh * scale);
  canvas.getContext('2d')!.drawImage(picture, (picture.width - sw) / 2, (picture.height - sh) / 2, sw, sh, 0, 0, canvas.width, canvas.height);

  const texture = new Texture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.userData.mimeType = 'image/jpeg';
  texture.needsUpdate = true;

  const solid = (c: string, metalness = 0) => new MeshStandardMaterial({ color: new Color(c), roughness: 0.75, metalness });
  const art = new Group();
  const body = new Mesh(new BoxGeometry(inner.w, inner.h, DEPTH), solid('#1a1612'));
  art.add(body);
  const face = new Mesh(new PlaneGeometry(inner.w, inner.h), new MeshStandardMaterial({ map: texture, roughness: 0.9, metalness: 0 }));
  face.position.z = DEPTH / 2 + 0.0008;
  art.add(face);
  if (frame) {
    const mat = solid(frame, frame === '#B8890F' ? 0.55 : 0);
    const bar = (bw: number, bh: number, x: number, y: number) => {
      const m = new Mesh(new BoxGeometry(bw, bh, DEPTH + 0.012), mat);
      m.position.set(x, y, 0.006);
      art.add(m);
    };
    bar(w, FRAME, 0, (h - FRAME) / 2);
    bar(w, FRAME, 0, -(h - FRAME) / 2);
    bar(FRAME, inner.h, -(w - FRAME) / 2, 0);
    bar(FRAME, inner.h, (w - FRAME) / 2, 0);
  }

  const glb = (await new GLTFExporter().parseAsync(art, { binary: true, maxTextureSize: MAX_PX })) as ArrayBuffer;
  const usdz = await wallUsdz(art);
  const thumb = document.createElement('canvas');
  const t = 160 / Math.max(canvas.width, canvas.height);
  thumb.width = Math.round(canvas.width * t); thumb.height = Math.round(canvas.height * t);
  thumb.getContext('2d')!.drawImage(canvas, 0, 0, thumb.width, thumb.height);
  return {
    url: URL.createObjectURL(new Blob([glb], { type: 'model/gltf-binary' })),
    usdz, art, backM: DEPTH / 2, widthCm, heightCm, quad, preview: thumb.toDataURL('image/jpeg', 0.85),
  };
}
