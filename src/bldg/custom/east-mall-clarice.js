// Hand-written builders for the east-mall-clarice zone, used by specs with features: [{ type: 'custom', name }].
// Each export: (ctx) => void. See src/bldg/index.js for ctx.
export default {
  // thin steel posts under a lifted canopy (minHeight block): one per footprint corner, `inset` m in from it
  posts(ctx) {
    const { ring, kit, height, addCircle, spec, feature } = ctx;
    const under = ctx.base + (spec.minHeight ?? 4), inset = feature.inset ?? 1.2, r = feature.radius ?? 0.16;
    const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length, cz = ring.reduce((s, p) => s + p[1], 0) / ring.length;
    for (const [px, pz] of ring) {
      const d = Math.hypot(cx - px, cz - pz) || 1, x = px + ((cx - px) / d) * inset, z = pz + ((cz - pz) / d) * inset;
      const g = height(x, z);
      kit.cyl(r, r, under - g + 0.2, 8, feature.color || spec.wall || '#3a4350', x, (under + g) / 2, z);
      addCircle(x, z, r + 0.05, under, g - 0.5);
    }
  },
};
