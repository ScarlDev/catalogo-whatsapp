/**
 * Comprime y redimensiona imágenes en el navegador antes de subirlas desde el celular.
 * Si el archivo ya es pequeño (< 350 KB) o el navegador no soporta canvas, devuelve el original.
 */
export async function comprimirImagenCliente(file, { maxAncho = 1200, calidad = 0.82 } = {}) {
  if (!file || typeof window === 'undefined') return file;
  if (file.size <= 350 * 1024) return file;

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);

      let { width, height } = img;
      if (width > maxAncho) {
        height = Math.round((height * maxAncho) / width);
        width = maxAncho;
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      const mimeDestino = file.type === 'image/png' ? 'image/webp' : 'image/jpeg';
      const extDestino = mimeDestino === 'image/webp' ? 'webp' : 'jpg';

      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) {
            resolve(file);
            return;
          }
          const nombreBase = file.name.replace(/\.[^.]+$/, '') || 'producto';
          resolve(new File([blob], `${nombreBase}.${extDestino}`, { type: mimeDestino }));
        },
        mimeDestino,
        calidad
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}
