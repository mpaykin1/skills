function getOrCreate3Slice(scene, sourceKey, width, height, slices, row = 0) {
  const texKey = `${sourceKey}_3slice_${row}_${width}x${height}`;
  if (scene.textures.exists(texKey)) return texKey;

  const src = scene.textures.get(sourceKey).getSourceImage();
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const sy = row * slices.frameH;
  const scaleY = height / slices.frameH;
  const seam = 1;

  const leftW = Math.max(1, Math.round(slices.left.w * scaleY));
  const rightW = Math.max(1, Math.round(slices.right.w * scaleY));
  const centerW = Math.max(1, width - leftW - rightW);

  ctx.drawImage(src, slices.left.x, sy, slices.left.w, slices.frameH, 0, 0, leftW + seam, height);
  ctx.drawImage(src, slices.center.x, sy, slices.center.w, slices.frameH, leftW - seam, 0, centerW + seam * 2, height);
  ctx.drawImage(src, slices.right.x, sy, slices.right.w, slices.frameH, leftW + centerW - seam, 0, rightW + seam, height);

  scene.textures.addCanvas(texKey, canvas);
  return texKey;
}
