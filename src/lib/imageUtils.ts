const MAX_DIMENSION = 1600;

export interface PreparedImage {
  dataUrl: string;
  naturalWidth: number;
  naturalHeight: number;
}

export function compressImageFile(file: File): Promise<PreparedImage> {
  return new Promise((resolve, reject) => {
    if (!['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(file.type)) {
      reject(new Error('Format foto harus PNG, JPG, atau WebP.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('File gambar tidak valid.'));
      img.onload = () => {
        let w = img.naturalWidth;
        let h = img.naturalHeight;
        if (w > MAX_DIMENSION || h > MAX_DIMENSION) {
          const ratio = Math.min(MAX_DIMENSION / w, MAX_DIMENSION / h);
          w = Math.max(1, Math.round(w * ratio));
          h = Math.max(1, Math.round(h * ratio));
        }

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Browser gagal memproses kanvas gambar.'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);

        const preserveAlpha = file.type === 'image/png' || file.type === 'image/webp';
        const outputMime = preserveAlpha ? 'image/png' : 'image/jpeg';
        const dataUrl = canvas.toDataURL(outputMime, preserveAlpha ? undefined : 0.9);
        resolve({
          dataUrl,
          naturalWidth: w,
          naturalHeight: h,
        });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export interface PreparedElementImage {
  dataUrl: string;
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp';
  naturalWidth: number;
  naturalHeight: number;
}

const ELEMENT_MAX_DIM = 960;
const ELEMENT_MAX_DATA_URL_LEN = 1_400_000; // safely fits within max 7 x 220KB Firestore chunks

export function compressElementForCloud(file: File): Promise<PreparedElementImage> {
  return new Promise((resolve, reject) => {
    if (!['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(file.type)) {
      reject(new Error('Format elemen harus PNG, JPG, atau WebP.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file elemen.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('File elemen tidak valid.'));
      img.onload = () => {
        let w = img.naturalWidth;
        let h = img.naturalHeight;
        if (w > ELEMENT_MAX_DIM || h > ELEMENT_MAX_DIM) {
          const ratio = Math.min(ELEMENT_MAX_DIM / w, ELEMENT_MAX_DIM / h);
          w = Math.max(1, Math.round(w * ratio));
          h = Math.max(1, Math.round(h * ratio));
        }

        const renderToDataUrl = (
          width: number,
          height: number,
          mime: 'image/png' | 'image/jpeg' | 'image/webp',
          quality?: number
        ): string => {
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('Browser gagal memproses kanvas elemen.');
          ctx.drawImage(img, 0, 0, width, height);
          return canvas.toDataURL(mime, quality);
        };

        try {
          const preserveAlpha = file.type === 'image/png' || file.type === 'image/webp';
          let mimeType: 'image/png' | 'image/jpeg' | 'image/webp' = preserveAlpha
            ? 'image/png'
            : 'image/jpeg';
          let dataUrl = renderToDataUrl(w, h, mimeType, preserveAlpha ? undefined : 0.86);

          // If transparent PNG is huge, convert to lossless/high-quality WebP preserving alpha
          if (preserveAlpha && dataUrl.length > ELEMENT_MAX_DATA_URL_LEN) {
            mimeType = 'image/webp';
            dataUrl = renderToDataUrl(w, h, 'image/webp', 0.85);
          }

          // Progressive resize if still exceeding safe cloud storage budget
          let attempt = 0;
          while (dataUrl.length > ELEMENT_MAX_DATA_URL_LEN && attempt < 4) {
            attempt += 1;
            w = Math.max(160, Math.round(w * 0.72));
            h = Math.max(160, Math.round(h * 0.72));
            dataUrl = renderToDataUrl(w, h, mimeType, mimeType === 'image/png' ? undefined : 0.8);
          }

          if (dataUrl.length > ELEMENT_MAX_DATA_URL_LEN) {
            reject(new Error('Ukuran gambar terlalu besar untuk disimpan. Coba gunakan file lebih kecil.'));
            return;
          }

          resolve({ dataUrl, mimeType, naturalWidth: w, naturalHeight: h });
        } catch (err) {
          reject(err);
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Gagal memuat gambar: ${src}`));
    img.src = src;
  });
}

const BRAND_LOGO_MAX_DIM = 480;
const BRAND_LOGO_MAX_LEN = 220_000;

export function compressBrandLogo(file: File): Promise<PreparedElementImage> {
  return new Promise((resolve, reject) => {
    if (!['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(file.type)) {
      reject(new Error('Logo harus berformat PNG, JPG, atau WebP.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file logo.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('File logo tidak valid.'));
      img.onload = () => {
        let w = img.naturalWidth;
        let h = img.naturalHeight;
        if (w > BRAND_LOGO_MAX_DIM || h > BRAND_LOGO_MAX_DIM) {
          const ratio = Math.min(BRAND_LOGO_MAX_DIM / w, BRAND_LOGO_MAX_DIM / h);
          w = Math.max(1, Math.round(w * ratio));
          h = Math.max(1, Math.round(h * ratio));
        }

        const render = (width: number, height: number, mime: 'image/png' | 'image/webp', q?: number) => {
          const c = document.createElement('canvas');
          c.width = width;
          c.height = height;
          const ctx = c.getContext('2d');
          if (!ctx) throw new Error('Browser gagal memproses kanvas logo.');
          ctx.drawImage(img, 0, 0, width, height);
          return c.toDataURL(mime, q);
        };

        try {
          let mimeType: 'image/png' | 'image/webp' = 'image/png';
          let dataUrl = render(w, h, mimeType);
          if (dataUrl.length > BRAND_LOGO_MAX_LEN) {
            mimeType = 'image/webp';
            dataUrl = render(w, h, mimeType, 0.85);
          }
          let attempt = 0;
          while (dataUrl.length > BRAND_LOGO_MAX_LEN && attempt < 4) {
            attempt += 1;
            w = Math.max(96, Math.round(w * 0.72));
            h = Math.max(96, Math.round(h * 0.72));
            dataUrl = render(w, h, mimeType, 0.78);
          }
          if (dataUrl.length > BRAND_LOGO_MAX_LEN) {
            reject(new Error('Ukuran logo terlalu besar. Gunakan PNG/WebP yang lebih ringkas.'));
            return;
          }
          resolve({ dataUrl, mimeType, naturalWidth: w, naturalHeight: h });
        } catch (err) {
          reject(err);
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
