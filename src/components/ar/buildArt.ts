import { BoxGeometry, Color, Group, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, Texture } from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

const DEPTH = 0.03; // canvas thickness in metres
const FRAME = 0.025;
const MAX_PX = 2048;

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((ok, fail) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => ok(img);
    img.onerror = () => fail(new Error('image'));
    img.src = src;
  });

/** Frame colour named in the finish label. Unframed finishes return null. */
export const frameColor = (finish = ''): string | null => {
  if (!/frame|إطار|اطار|cadre/i.test(finish) || /without|بدون|بلا|sans/i.test(finish)) return null;
  if (/gold|ذهب|doré/i.test(finish)) return '#B8890F';
  if (/white|أبيض|ابيض|blanc/i.test(finish)) return '#F2EFE8';
  if (/wood|خشب|bois/i.test(finish)) return '#7A4A24';
  return '#111111';
};

export interface ArtModel { url: string; widthCm: number; heightCm: number }

/**
 * Builds the painting as a 3D object in real metres (glTF units), so AR shows it at true size.
 * The listed size is the outer size; a frame sits inside it.
 */
export async function buildArt(image: string, size: { w: number; h: number }, finish?: string): Promise<ArtModel> {
  const img = await loadImage(image);
  // match the listed size to the artwork's orientation
  const landscape = img.naturalWidth > img.naturalHeight;
  const widthCm = landscape ? Math.max(size.w, size.h) : Math.min(size.w, size.h);
  const heightCm = landscape ? Math.min(size.w, size.h) : Math.max(size.w, size.h);
  const w = widthCm / 100, h = heightCm / 100;
  const frame = frameColor(finish);
  const inner = { w: w - (frame ? FRAME * 2 : 0), h: h - (frame ? FRAME * 2 : 0) };

  // crop like a print would (cover), keeping as much resolution as the source has
  const aspect = inner.w / inner.h;
  let sw = img.naturalWidth, sh = img.naturalHeight;
  if (sw / sh > aspect) sw = sh * aspect; else sh = sw / aspect;
  const scale = Math.min(1, MAX_PX / Math.max(sw, sh));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(sw * scale);
  canvas.height = Math.round(sh * scale);
  canvas.getContext('2d')!.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, 0, 0, canvas.width, canvas.height);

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
  return { url: URL.createObjectURL(new Blob([glb], { type: 'model/gltf-binary' })), widthCm, heightCm };
}
