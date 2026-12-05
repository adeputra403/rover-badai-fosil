// Isometric projection for Fossil Storm Rover: world (x, z) ground plane
// plus a height offset, projected to screen pixels. Screen axes:
//   +x (east)  -> down-right, +z (south) -> down-left, up -> -y.
// A circle on the ground projects to an ellipse with rx = r * 1.2247,
// ry = r * 0.7071.
export const ISO_COS = 0.8660254; // cos(30deg)
export const ISO_SIN = 0.5; // sin(30deg)
export const ZOOM = 1.35; // world -> screen magnification (bigger rover, denser scene)
export const CENTER_X = 640;
export const CENTER_Y = 430;

/** Project world (x, z) at height h to screen, given camera {px, py}
 *  (the raw projected position the camera is centred on). */
export function project(x, z, h, cam) {
  const px = (x - z) * ISO_COS;
  const py = (x + z) * ISO_SIN - h;
  return [(px - cam.px) * ZOOM + CENTER_X, (py - cam.py) * ZOOM + CENTER_Y];
}

/** Screen-space radii of a ground circle of world radius r. */
export function groundRadii(r) {
  return [r * 1.2247449 * ZOOM, r * 0.7071068 * ZOOM];
}

/** Fill a polygon given as a flat [x1, y1, x2, y2, ...] list. */
export function poly(ctx, pts, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.closePath();
  ctx.fill();
}
