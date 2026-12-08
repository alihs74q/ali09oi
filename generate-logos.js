// Generate precise SVG for the Oliva logo matching the uploaded image
import fs from 'fs';

// The authentic Oliva Mark SVG
const markSvgPaths = `
  <!-- Outer Bean Oval -->
  <path d="M160 12 C72 12 12 78 12 158 C12 238 72 304 160 304 C248 304 308 238 308 158 C308 78 248 12 160 12 Z" fill="#364B28" />
  
  <!-- Inner White Shape -->
  <path d="M160 26 C82 26 26 84 26 158 C26 232 82 290 160 290 C238 290 294 232 294 158 C294 84 238 26 160 26 Z" fill="#FFFFFF" />

  <!-- Left Inner Bean Solid Arc -->
  <path d="M26 158 C26 102 54 50 94 38 C68 58 50 102 50 158 C50 214 68 258 94 278 C54 266 26 214 26 158 Z" fill="#364B28" />

  <!-- Upper Right Bean Solid Crescent (Silhouette) -->
  <path d="M294 158 C294 104 274 56 242 42 C264 62 278 106 278 158 C278 168 276 178 273 187 C286 179 294 169 294 158 Z" fill="#364B28" />

  <!-- Coffee Cup Body -->
  <path d="M108 180 C108 180 114 236 160 242 C206 236 212 180 212 180 Z" fill="#364B28" />
  
  <!-- Coffee Cup Rim -->
  <ellipse cx="160" cy="180" rx="52" ry="12.5" fill="#364B28" />
  <ellipse cx="160" cy="179" rx="46.5" ry="9" fill="#FFFFFF" />

  <!-- Coffee Cup Handle -->
  <path d="M210 186 C226 186 237 197 236 212 C235 227 222 234 207 234" stroke="#364B28" stroke-width="9" stroke-linecap="round" fill="none" />

  <!-- Fluid Rising Steam S-Curve -->
  <path d="M160 170 C149 146 140 124 155 98 C169 72 168 58 157 36" stroke="#364B28" stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round" fill="none" />
`;

// Vector text paths for OLIVA in classical Roman / Didone serif typography
const olivaTextPaths = `
  <!-- O -->
  <path d="M 68 355 C 52 355 42 342 42 322 C 42 302 52 289 68 289 C 84 289 94 302 94 322 C 94 342 84 355 68 355 Z M 68 350 C 78 350 83 339 83 322 C 83 305 78 294 68 294 C 58 294 53 305 53 322 C 53 339 58 350 68 350 Z" fill="#2E3D1E" />
  
  <!-- L -->
  <path d="M 112 290 L 122 290 L 122 346 L 148 346 L 148 354 L 112 354 Z" fill="#2E3D1E" />
  
  <!-- I -->
  <path d="M 166 290 L 176 290 L 176 354 L 166 354 Z" fill="#2E3D1E" />
  
  <!-- V -->
  <path d="M 194 290 L 208 290 L 218 343 L 228 290 L 238 290 L 223 354 L 213 354 Z" fill="#2E3D1E" />
  
  <!-- A -->
  <path d="M 264 290 L 274 290 L 294 354 L 283 354 L 278 338 L 260 338 L 255 354 L 245 354 Z M 263 329 L 275 329 L 269 308 Z" fill="#2E3D1E" />
`;

// Full Vertical Logo SVG (320 x 400)
const fullLogoSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 400" width="100%" height="100%">
  <g id="logo-mark">
    ${markSvgPaths}
  </g>
  
  <g id="logo-text">
    ${olivaTextPaths}
  </g>
  
  <!-- Subtitle Tagline: — FROM COURT TO CUP — -->
  <g id="logo-subtitle">
    <line x1="50" y1="376" x2="82" y2="376" stroke="#2E3D1E" stroke-width="1.2" opacity="0.8" />
    <text x="160" y="380" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif" font-size="10.5" font-weight="700" letter-spacing="3" fill="#2E3D1E" text-anchor="middle">FROM COURT TO CUP</text>
    <line x1="238" y1="376" x2="270" y2="376" stroke="#2E3D1E" stroke-width="1.2" opacity="0.8" />
  </g>
</svg>`;

// Horizontal Logo SVG (380 x 100)
const horizontalLogoSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 100" width="100%" height="100%">
  <!-- Scaled Mark on Left -->
  <g transform="translate(10, 5) scale(0.28)">
    ${markSvgPaths}
  </g>
  
  <!-- Typography on Right -->
  <g transform="translate(70, -255)">
    ${olivaTextPaths}
  </g>
  
  <g transform="translate(70, -305)">
    <line x1="45" y1="377" x2="68" y2="377" stroke="#2E3D1E" stroke-width="1.2" opacity="0.8" />
    <text x="145" y="381" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif" font-size="9" font-weight="700" letter-spacing="2.5" fill="#2E3D1E" text-anchor="middle">FROM COURT TO CUP</text>
    <line x1="222" y1="377" x2="245" y2="377" stroke="#2E3D1E" stroke-width="1.2" opacity="0.8" />
  </g>
</svg>`;

// Pure Logo Mark SVG (320 x 320)
const markOnlySvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320" width="100%" height="100%">
  <g id="logo-mark">
    ${markSvgPaths}
  </g>
</svg>`;

fs.writeFileSync('public/oliva-logo.svg', fullLogoSvg);
fs.writeFileSync('public/oliva-logo-horizontal.svg', horizontalLogoSvg);
fs.writeFileSync('public/oliva-logo-mark.svg', markOnlySvg);

console.log('Successfully generated public SVG logo files.');
