import * as THREE from 'three';
import schoolRedBrickUrl from '../assets/images/school_red_brick_1798681351033.jpg';
import schoolTerrazzoUrl from '../assets/images/school_terrazzo_floor_1798681351707.jpg';
import schoolPlasterUrl from '../assets/images/school_plaster_wall_1798681351890.jpg';
import schoolAsphaltUrl from '../assets/images/school_asphalt_road_1798681352155.jpg';
import schoolOakWoodUrl from '../assets/images/school_oak_wood_1798681351986.jpg';
import schoolGrassUrl from '../assets/images/school_grass_lawn_1798681352380.jpg';

export interface SchoolRealTextureSet {
  brick: THREE.Texture;
  terrazzo: THREE.Texture;
  plaster: THREE.Texture;
  roofPlaster: THREE.Texture;
  oak: THREE.Texture;
  oakDoor: THREE.Texture;
  asphaltHoriz: THREE.Texture;
  asphaltVert: THREE.Texture;
  grass: THREE.Texture;
  bathTile: THREE.CanvasTexture;
}

/**
 * Loads the bundled photorealistic 512x512 seamless school textures (ES-imported
 * so Vite bundles them cleanly into dist/assets/ with zero 404s inside Android APK).
 */
export function loadSchoolRealTextures(
  maxAnisotropy: number,
  trackTex: <T extends THREE.Texture>(t: T) => T
): SchoolRealTextureSet {
  const loader = new THREE.TextureLoader();
  const aniso = Math.max(1, Math.min(4, maxAnisotropy));

  const setup = (
    url: string,
    repeatX: number,
    repeatY: number,
    rotation = 0,
    isColor = true
  ): THREE.Texture => {
    const tex = loader.load(url);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = aniso;
    if (rotation !== 0) {
      tex.center.set(0.5, 0.5);
      tex.rotation = rotation;
    }
    if (isColor) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    return trackTex(tex);
  };

  const brick = setup(schoolRedBrickUrl, 3.0, 2.0);
  const terrazzo = setup(schoolTerrazzoUrl, 4.0, 4.0);
  const plaster = setup(schoolPlasterUrl, 2.5, 1.5);
  const roofPlaster = setup(schoolPlasterUrl, 4.0, 4.0);
  const oak = setup(schoolOakWoodUrl, 2.0, 2.0);
  const oakDoor = setup(schoolOakWoodUrl, 1.0, 2.0, Math.PI / 2);
  const asphaltHoriz = setup(schoolAsphaltUrl, 18, 2.2);
  const asphaltVert = setup(schoolAsphaltUrl, 2.2, 18, Math.PI / 2);
  const grass = setup(schoolGrassUrl, 64, 64);

  // Crisp realistic white-sky ceramic mosaic tile for school restrooms (offline canvas)
  const bathTile = trackTex(createRealisticRestroomTileTexture(aniso));

  return {
    brick,
    terrazzo,
    plaster,
    roofPlaster,
    oak,
    oakDoor,
    asphaltHoriz,
    asphaltVert,
    grass,
    bathTile,
  };
}

/** Realistic glazed square ceramic tile texture with subtle grout shadows for school restrooms. */
function createRealisticRestroomTileTexture(aniso: number): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  // Light gray cement grout
  ctx.fillStyle = '#aeb6bf';
  ctx.fillRect(0, 0, size, size);

  const cells = 4;
  const cell = size / cells;
  const grout = 3;
  const tones = ['#eef4f8', '#e5eff6', '#f2f7fa', '#e1ebf2'];

  for (let r = 0; r < cells; r++) {
    for (let col = 0; col < cells; col++) {
      const x = col * cell + grout * 0.5;
      const y = r * cell + grout * 0.5;
      const w = cell - grout;
      const h = cell - grout;
      ctx.fillStyle = tones[(r * 3 + col) % tones.length];
      ctx.fillRect(x, y, w, h);

      // Subtle ceramic bevel highlight & bottom shadow
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.fillRect(x, y, w, 2);
      ctx.fillRect(x, y, 2, h);
      ctx.fillStyle = 'rgba(110, 128, 146, 0.22)';
      ctx.fillRect(x, y + h - 2, w, 2);
      ctx.fillRect(x + w - 2, y, 2, h);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 5);
  tex.anisotropy = aniso;
  return tex;
}
