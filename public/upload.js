// Pure rules for the photo-upload path (no camera needed).
export const MAX_FILE = 20 * 1024 * 1024;
export const MAX_SIDE = 1600;

export function checkFile(file) {
  if (!file || !file.size) return {ok: false, reason: 'empty', message: '빈 파일이에요. 다른 사진을 골라 주세요.'};
  if (!String(file.type).startsWith('image/')) return {ok: false, reason: 'not_image', message: '이미지 파일만 올릴 수 있어요.'};
  if (file.size > MAX_FILE) return {ok: false, reason: 'too_large', message: '20MB 이하의 사진을 올려 주세요.'};
  return {ok: true};
}

export function fitSize(width, height, max = MAX_SIDE) {
  const scale = Math.min(1, max / Math.max(width, height));
  return [Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale))];
}

// Hiding the page must release the camera, but must not discard a photo result.
export function shouldStopOnHide(hidden, cameraActive) {
  return hidden && cameraActive;
}
