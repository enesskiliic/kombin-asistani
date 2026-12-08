import { COLORS, UPLOAD_RULES } from '../constants/vocab.js';

// İstemci tarafı dosya kontrolü (İG-04). Sunucu yine de doğrulamalıdır (GG-06).
export function validateImageFile(file) {
  if (!UPLOAD_RULES.acceptedTypes.includes(file.type)) {
    return `"${file.name}" desteklenmiyor. Yalnızca JPG, PNG veya WEBP yükleyebilirsiniz.`;
  }
  if (file.size > UPLOAD_RULES.maxSizeMB * 1024 * 1024) {
    return `"${file.name}" çok büyük (${(file.size / 1024 / 1024).toFixed(1)} MB). En fazla ${UPLOAD_RULES.maxSizeMB} MB olabilir.`;
  }
  return null;
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Görsel okunamadı'));
    img.src = src;
  });
}

// Görseli küçültüp dataURL'e çevirir (sahte modda localStorage'a sığması için).
export async function fileToResizedDataUrl(file, maxSide = 480) {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.8);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// Sahte mod için basit renk tahmini: görselin orta bölgesinin ortalama
// rengini sözlükteki en yakın renge eşler. Gerçek tahmin backend'deki modelde.
export async function estimateDominantColor(dataUrl) {
  const img = await loadImage(dataUrl);
  const size = 40;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  // Ortadaki %60'lık alan (kenardaki zemin rengini azaltmak için)
  const sx = img.width * 0.2;
  const sy = img.height * 0.2;
  ctx.drawImage(img, sx, sy, img.width * 0.6, img.height * 0.6, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);
  let r = 0, g = 0, b = 0;
  const count = data.length / 4;
  for (let i = 0; i < data.length; i += 4) {
    r += data[i];
    g += data[i + 1];
    b += data[i + 2];
  }
  const avg = [r / count, g / count, b / count];
  let best = COLORS[0];
  let bestDist = Infinity;
  for (const c of COLORS) {
    const [cr, cg, cb] = hexToRgb(c.hex);
    const d = (cr - avg[0]) ** 2 + (cg - avg[1]) ** 2 + (cb - avg[2]) ** 2;
    if (d < bestDist) {
      bestDist = d;
      best = c;
    }
  }
  return best.value;
}
