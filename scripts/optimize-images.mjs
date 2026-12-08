import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

const publicDir = path.resolve('public');
const shishaDir = path.resolve('public/images/shisha');

async function optimizeImages() {
  console.log('🚀 Starting Sharp image optimization pipeline...');

  // 1. Hero Image Variants (640w, 960w, 1280w, 1600w)
  const heroSource = fs.existsSync(path.join(publicDir, 'hero-image.webp'))
    ? path.join(publicDir, 'hero-image.webp')
    : path.join(publicDir, 'hero-image.png');

  const heroWidths = [640, 960, 1280, 1600];

  for (const width of heroWidths) {
    // WebP
    const webpOut = path.join(publicDir, `hero-image-${width}w.webp`);
    await sharp(heroSource)
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 82, effort: 6 })
      .toFile(webpOut);
    const webpStat = fs.statSync(webpOut);
    console.log(`✓ Generated ${path.basename(webpOut)}: ${(webpStat.size / 1024).toFixed(1)} KB`);

    // AVIF
    const avifOut = path.join(publicDir, `hero-image-${width}w.avif`);
    await sharp(heroSource)
      .resize({ width, withoutEnlargement: true })
      .avif({ quality: 75, effort: 6 })
      .toFile(avifOut);
    const avifStat = fs.statSync(avifOut);
    console.log(`✓ Generated ${path.basename(avifOut)}: ${(avifStat.size / 1024).toFixed(1)} KB`);

    // JPG Fallback
    const jpgOut = path.join(publicDir, `hero-image-${width}w.jpg`);
    await sharp(heroSource)
      .resize({ width, withoutEnlargement: true })
      .jpeg({ quality: 80, progressive: true })
      .toFile(jpgOut);
    const jpgStat = fs.statSync(jpgOut);
    console.log(`✓ Generated ${path.basename(jpgOut)}: ${(jpgStat.size / 1024).toFixed(1)} KB`);
  }

  // 2. Logo Optimization (Retina 480w, displays at ~180px in header)
  const logoSource = path.join(publicDir, 'logo.png');
  if (fs.existsSync(logoSource)) {
    const logoWebp = path.join(publicDir, 'logo-optimized.webp');
    await sharp(logoSource)
      .resize({ width: 480, withoutEnlargement: true })
      .webp({ quality: 88, effort: 6 })
      .toFile(logoWebp);
    const logoWebpStat = fs.statSync(logoWebp);
    console.log(`✓ Generated logo-optimized.webp: ${(logoWebpStat.size / 1024).toFixed(1)} KB`);

    const logoPng = path.join(publicDir, 'logo-optimized.png');
    await sharp(logoSource)
      .resize({ width: 480, withoutEnlargement: true })
      .png({ compressionLevel: 9 })
      .toFile(logoPng);
    const logoPngStat = fs.statSync(logoPng);
    console.log(`✓ Generated logo-optimized.png: ${(logoPngStat.size / 1024).toFixed(1)} KB`);

    // Smaller mobile logo (280w)
    const logoSmallWebp = path.join(publicDir, 'logo-small.webp');
    await sharp(logoSource)
      .resize({ width: 280, withoutEnlargement: true })
      .webp({ quality: 88, effort: 6 })
      .toFile(logoSmallWebp);
    const logoSmallStat = fs.statSync(logoSmallWebp);
    console.log(`✓ Generated logo-small.webp: ${(logoSmallStat.size / 1024).toFixed(1)} KB`);
  }

  // 3. Shisha Image Optimization
  if (fs.existsSync(shishaDir)) {
    const shishaFiles = ['double-apple.png', 'grape-mint.png', 'lemon-mint.png', 'tanbak.png'];
    const shishaWidths = [320, 480, 640];

    for (const file of shishaFiles) {
      const srcPath = path.join(shishaDir, file);
      if (!fs.existsSync(srcPath)) continue;

      const baseName = path.parse(file).name;

      for (const width of shishaWidths) {
        const outWebp = path.join(shishaDir, `${baseName}-${width}w.webp`);
        await sharp(srcPath)
          .resize({ width, withoutEnlargement: true })
          .webp({ quality: 82, effort: 6 })
          .toFile(outWebp);
        const stat = fs.statSync(outWebp);
        console.log(`✓ Generated shisha ${path.basename(outWebp)}: ${(stat.size / 1024).toFixed(1)} KB`);
      }

      // Default optimized webp
      const defaultWebp = path.join(shishaDir, `${baseName}.webp`);
      await sharp(srcPath)
        .resize({ width: 480, withoutEnlargement: true })
        .webp({ quality: 82, effort: 6 })
        .toFile(defaultWebp);
      const defStat = fs.statSync(defaultWebp);
      console.log(`✓ Generated shisha default ${path.basename(defaultWebp)}: ${(defStat.size / 1024).toFixed(1)} KB`);
    }
  }

  console.log('🎉 Sharp image optimization completed successfully!');
}

optimizeImages().catch((err) => {
  console.error('Error optimizing images:', err);
  process.exit(1);
});
