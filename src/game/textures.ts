import * as THREE from 'three';

export function createAsphaltTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Deep wet monsoon basalt asphalt base
  ctx.fillStyle = '#0c1018';
  ctx.fillRect(0, 0, 512, 512);

  // Fine mineral aggregate texture
  for (let i = 0; i < 6500; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const y = (Math.sin(i * 78.233) * 19341.123) % 1;
    const px = Math.abs(x) * 512;
    const py = Math.abs(y) * 512;
    const shade = 14 + ((i * 17) % 22);
    ctx.fillStyle = `rgb(${shade}, ${shade + 3}, ${shade + 8})`;
    ctx.fillRect(px, py, 2, 2);
  }

  // Subtle paved block expansion joints
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.75)';
  ctx.lineWidth = 2;
  for (let g = 0; g <= 512; g += 128) {
    ctx.beginPath();
    ctx.moveTo(g, 0);
    ctx.lineTo(g, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, g);
    ctx.lineTo(512, g);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createAsphaltRoughnessTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Base damp asphalt roughness (~0.74)
  ctx.fillStyle = '#bdbdbd';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle low-contrast monsoon damp sheen patches (no hard mirror discs)
  for (let i = 0; i < 14; i++) {
    const cx = Math.abs(Math.sin(i * 31.7) * 400) + 56;
    const cy = Math.abs(Math.cos(i * 19.3) * 400) + 56;
    const rad = 48 + (i % 4) * 22;
    const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, rad);
    grad.addColorStop(0, 'rgba(122, 122, 122, 0.55)');
    grad.addColorStop(0.55, 'rgba(155, 155, 155, 0.25)');
    grad.addColorStop(1, 'rgba(189, 189, 189, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine asphalt mineral aggregate grain
  for (let i = 0; i < 1600; i++) {
    const gx = Math.abs(Math.sin(i * 12.9898) * 512) % 512;
    const gy = Math.abs(Math.cos(i * 78.233) * 512) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(218, 218, 218, 0.35)' : 'rgba(92, 92, 92, 0.35)';
    ctx.fillRect(gx, gy, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createRoadStripTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#090d15';
  ctx.fillRect(0, 0, 256, 512);

  // Subtle tire wear tracks
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.fillRect(52, 0, 32, 512);
  ctx.fillRect(172, 0, 32, 512);

  // Concrete edge curb markings & subtle amber/white lane paint
  ctx.fillStyle = '#d97706';
  ctx.fillRect(8, 0, 6, 512);
  ctx.fillRect(242, 0, 6, 512);

  // Center dashed saffron-white lane divider
  ctx.fillStyle = '#f59e0b';
  for (let y = 18; y < 512; y += 96) {
    ctx.fillRect(122, y, 10, 52);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createSidewalkTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#272c3a';
  ctx.fillRect(0, 0, 256, 256);

  // Granite / sandstone interlocking paver tiles
  for (let y = 0; y < 256; y += 32) {
    for (let x = 0; x < 256; x += 32) {
      const alt = ((x + y) / 32) % 2 === 0;
      ctx.fillStyle = alt ? '#2d3343' : '#242937';
      ctx.fillRect(x + 1, y + 1, 30, 30);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(24, 24);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createFacadeTexture(
  baseHex: string,
  accentHex: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle concrete/sandstone cladding seams
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.32)';
  ctx.lineWidth = 2;
  for (let y = 0; y < 512; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Architectural recessed ribs & jharokha arched glass windows with interior depth
  for (let row = 0; row < 4; row++) {
    const y = 26 + row * 124;
    for (let col = 0; col < 4; col++) {
      const x = 28 + col * 120;
      const lit = (row * 7 + col * 13) % 5 !== 0;

      // Dark stone frame
      ctx.fillStyle = '#090c14';
      ctx.beginPath();
      ctx.moveTo(x - 4, y + 84);
      ctx.lineTo(x - 4, y + 26);
      ctx.quadraticCurveTo(x + 34, y - 10, x + 72, y + 26);
      ctx.lineTo(x + 72, y + 84);
      ctx.closePath();
      ctx.fill();

      // Interior room glow gradient or night reflection
      const grad = ctx.createLinearGradient(x, y, x, y + 80);
      if (lit) {
        grad.addColorStop(0, accentHex);
        grad.addColorStop(1, '#1e293b');
      } else {
        grad.addColorStop(0, '#1e293b');
        grad.addColorStop(1, '#090d16');
      }
      ctx.fillStyle = grad;
      ctx.globalAlpha = lit ? 0.78 : 0.95;
      ctx.beginPath();
      ctx.moveTo(x, y + 80);
      ctx.lineTo(x, y + 28);
      ctx.quadraticCurveTo(x + 34, y - 4, x + 68, y + 28);
      ctx.lineTo(x + 68, y + 80);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;

      // Window mullion bars
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 34, y + 8);
      ctx.lineTo(x + 34, y + 80);
      ctx.moveTo(x, y + 46);
      ctx.lineTo(x + 68, y + 46);
      ctx.stroke();
    }
  }

  // Horizontal ornamental frieze band
  ctx.fillStyle = accentHex;
  ctx.globalAlpha = 0.28;
  ctx.fillRect(0, 496, 512, 8);
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createNeonSignTexture(
  label: string,
  accentColorHex: number,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  const accent = '#' + accentColorHex.toString(16).padStart(6, '0');

  ctx.fillStyle = '#070a12';
  ctx.fillRect(0, 0, 512, 160);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 492, 140);

  ctx.fillStyle = accent;
  ctx.fillRect(22, 22, 14, 14);
  ctx.fillRect(476, 22, 14, 14);
  ctx.fillRect(22, 124, 14, 14);
  ctx.fillRect(476, 124, 14, 14);

  ctx.font = 'bold 56px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = accent;
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#fff8eb';
  ctx.fillText(label, 256, 84);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createLicensePlateTexture(plateText: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(0, 0, 38, 64);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('IND', 19, 38);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 28px monospace';
  ctx.fillText(plateText, 145, 42);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.78)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.36)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createStoneBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const x = Math.abs(Math.sin(i * 19.3) * 9999) % 256;
    const y = Math.abs(Math.cos(i * 41.7) * 9999) % 256;
    const v = 90 + (i % 80);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 4, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  return tex;
}

export function createWaterTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#093548');
  grad.addColorStop(0.5, '#0e4c63');
  grad.addColorStop(1, '#082c3d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Shimmering river current ripples & subtle saffron-cyan reflections
  for (let i = 0; i < 65; i++) {
    const x = (i * 73) % 512;
    const y = (i * 137) % 512;
    const w = 44 + (i % 5) * 26;
    ctx.fillStyle = i % 5 === 0 ? 'rgba(251, 191, 36, 0.14)' : 'rgba(56, 189, 248, 0.22)';
    ctx.fillRect(x, y, w, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 14);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createMarbleTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f1eee7';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle Makrana marble veining
  ctx.strokeStyle = 'rgba(180, 170, 152, 0.28)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 16; i++) {
    ctx.beginPath();
    const sy = i * 32;
    ctx.moveTo(0, sy);
    ctx.bezierCurveTo(160, sy + ((i % 3) - 1) * 24, 340, sy - ((i % 2) * 18), 512, sy + 10);
    ctx.stroke();
  }

  // Carved sandstone/marble panel grid lines
  ctx.strokeStyle = 'rgba(148, 138, 122, 0.22)';
  ctx.lineWidth = 1.5;
  for (let x = 0; x < 512; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  for (let y = 0; y < 512; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createSkinDetailTexture(baseHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle organic skin warmth & pore micro-variation (prevents plastic/wax look)
  for (let i = 0; i < 1800; i++) {
    const x = Math.abs(Math.sin(i * 14.37) * 256) % 256;
    const y = Math.abs(Math.cos(i * 39.11) * 256) % 256;
    ctx.fillStyle =
      i % 3 === 0 ? 'rgba(255, 220, 195, 0.045)' : 'rgba(48, 22, 10, 0.045)';
    ctx.fillRect(x, y, 3, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFabricWeaveTexture(
  baseHex: string,
  weaveOpacity = 0.08,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = `rgba(255, 255, 255, ${weaveOpacity})`;
  ctx.lineWidth = 1;
  for (let i = 0; i < 256; i += 6) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
  }
  ctx.strokeStyle = `rgba(0, 0, 0, ${weaveOpacity * 1.4})`;
  for (let j = 0; j < 256; j += 6) {
    ctx.beginPath();
    ctx.moveTo(0, j);
    ctx.lineTo(256, j);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

export function createCrosswalkTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 256, 128);
  ctx.fillStyle = 'rgba(241, 245, 249, 0.82)';
  for (let x = 10; x < 246; x += 42) {
    ctx.fillRect(x, 12, 24, 104);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}


