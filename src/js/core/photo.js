/** Phone photos are 3–12 MB: shrink to ~1280 px JPEG (≈150–300 KB) before uploading. */
export async function shrinkPhoto(file, max = 1280, quality = 0.72) {
  let img;
  try {
    img = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('photo_failed'));
      el.src = URL.createObjectURL(file);
    });
  }
  const w = img.width || img.naturalWidth;
  const h = img.height || img.naturalHeight;
  const k = Math.min(1, max / Math.max(w, h));
  const c = document.createElement('canvas');
  c.width = Math.round(w * k);
  c.height = Math.round(h * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  const blob = await new Promise((resolve) => c.toBlob(resolve, 'image/jpeg', quality));
  if (!blob) throw new Error('photo_failed');
  return blob;
}
