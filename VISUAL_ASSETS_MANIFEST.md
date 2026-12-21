# LINGUISTICS — Visual Assets Manifest

**Complete inventory of all missing/placeholder imagery required for production deployment.**

Each entry specifies the exact filename, location, dimensions, subject matter, styling requirements, and integration instructions.

---

## 1. HERO SECTION — Editorial Homepage

### 1.1 Hero Background Image
**File**: `/public/images/hero-background.jpg`  
**Current**: SVG placeholder at `/public/images/hero-editorial.svg`  
**Location**: `src/components/sections/HeroSection.tsx` → HERO_IMAGE.src  
**Dimensions**: 1920×1080px (16:9, Full HD)  
**Usage**: Hero background layer with 3D parallax effect (desktop), static mobile

**Subject**: Editorial fashion studio photography  
- Primary: One luxury garment (tailored blazer, coat, or dress) as the focal point
- Silhouette shot or three-quarter view, suggesting movement/drape
- Setting: Minimalist studio environment with soft directional lighting
- Garment color: Burgundy, charcoal, or ivory (preferably burgundy for brand consistency)

**Lighting & Composition**:
- Soft key light from upper left (45° angle)
- Minimal fill light (preserve shadows and depth)
- Raking light across fabric to emphasize texture and drape
- Background: Charcoal (#0a0a0a) or neutral dark gray, slightly textured

**Color Requirements**:
- Color palette: Charcoal, burgundy, ivory, natural whites
- Avoid: Saturated colors, warm golds, bright accents
- Desaturation acceptable for a moody, premium feel

**Technical Specs**:
- Format: JPEG (lossy, optimized for file size)
- File size: < 300 KB (after optimization)
- DPI: 72 (web-optimized)
- Color profile: sRGB
- No transparency required
- Must scale cleanly to 1200×675px (tablet) and mobile (various widths)

---

## 2. VALUE PROPOSITIONS — Homepage Features

### 2.1 Personalized Value Prop Image
**File**: `/public/images/value-personalized.jpg`  
**Current**: Minimal SVG placeholder  
**Location**: `src/components/sections/ValuePropsSection.tsx` → VALUE_PROPS[0].image  
**Dimensions**: 400×400px (1:1 Square)  
**Usage**: Card image in 3-column responsive grid (1 col mobile, 2 col tablet, 3 col desktop)

**Subject**: Single tailored garment (editorial-style)
- A complete, single piece (blouse, trousers, or jacket) centered
- Suggests personal curation and careful selection
- Full-length or detail shot showing the garment's proportions and tailoring

**Lighting & Composition**:
- Studio lighting, well-lit and clean
- Garment as sole focus (minimal background)
- Soft shadows to show form and dimension
- Background: Charcoal, navy, or warm neutral (gray-beige)

**Color Requirements**:
- Garment: Ivory, natural, cream, or soft neutral
- Background: Dark (charcoal, navy, deep brown) to contrast
- Overall: Sophisticated, editorial, premium feel

**Technical Specs**:
- Format: JPEG
- File size: < 150 KB
- DPI: 72 (web-optimized)
- Color profile: sRGB
- No transparency required

---

### 2.2 AI-Powered Value Prop Image
**File**: `/public/images/value-ai-powered.jpg`  
**Current**: Minimal SVG placeholder  
**Location**: `src/components/sections/ValuePropsSection.tsx` → VALUE_PROPS[1].image  
**Dimensions**: 400×400px (1:1 Square)  
**Usage**: Card image in responsive grid (same as 2.1)

**Subject**: Detailed garment photograph (fabric/texture focus)
- Luxury fabric garment with visible texture, weave, or drape
- Suggests precision, intelligence, and understanding of craft
- Could be: silk camisole, wool blazer, linen shirt, or textured sweater

**Lighting & Composition**:
- Dramatic raking light to emphasize fabric texture
- Detail shot or close-up (crop from full garment)
- Light creates contrast and highlights material quality
- Background: Charcoal or muted neutral that lets fabric stand out

**Color Requirements**:
- Garment: Burgundy, charcoal, or ivory
- Background: Opposite tone for high contrast
- Overall: Luxurious, detailed, premium craftsmanship

**Technical Specs**:
- Format: JPEG
- File size: < 150 KB
- DPI: 72 (web-optimized)
- Color profile: sRGB
- No transparency required

---

### 2.3 Instant Value Prop Image
**File**: `/public/images/value-instant.jpg`  
**Current**: Minimal SVG placeholder  
**Location**: `src/components/sections/ValuePropsSection.tsx` → VALUE_PROPS[2].image  
**Dimensions**: 400×400px (1:1 Square)  
**Usage**: Card image in responsive grid (same as 2.1 & 2.2)

**Subject**: Complete outfit or garment styled accessory
- Shows readiness and immediacy
- Could be: Styled jacket with scarf, complete look, or accessory detail
- Suggests "ready to wear, ready to go"

**Lighting & Composition**:
- Studio lighting with clean, bright exposure
- Dynamic composition (slight angle, fold, or drape for movement)
- Shows styling and finished quality
- Background: Dark (charcoal, navy) or neutral (taupe)

**Color Requirements**:
- Garment: Burgundy or ivory (brand colors)
- Background: Charcoal or dark neutral
- Overall: Bright, polished, ready-to-wear feeling

**Technical Specs**:
- Format: JPEG
- File size: < 150 KB
- DPI: 72 (web-optimized)
- Color profile: sRGB
- No transparency required

---

## 3. ATELIER WORKSPACE — Product Garments

**Location**: `src/data/products.ts` → products[].image  
**Usage**: Product cards in workspace, garment editorial displays, outfit compositions  
**Current**: Unsplash URLs (temporary)

### Product Catalog (15 garments)

Each garment requires:
- **Primary image**: 500×600px (5:6 portrait, typical apparel ratio)
- **Alternative images**: 500×600px (2-3 additional angles per garment)
- **Thumbnail**: 80×100px (auto-generated from primary)

---

#### 3.1 Oversized Linen Blazer
**File**: `/public/images/garment-linen-blazer-primary.jpg`  
**Product ID**: "1"  
**Variants**:
- `/public/images/garment-linen-blazer-alt1.jpg` (back view or detail)
- `/public/images/garment-linen-blazer-alt2.jpg` (worn/styled on figure)

**Dimensions**: 500×600px (5:6)  
**Subject**: 
- Primary: Front-view blazer on flat lay or dress form, shoulders square
- Shows: Notch lapels, button details, patch pocket construction, linen texture
- Color: Natural linen (off-white/cream) OR charcoal

**Lighting**:
- Studio light, even exposure
- Slight shadow to show fold and dimension
- Background: Pure white (#FFFFFF) or charcoal (#0a0a0a)

**Technical Specs**:
- Format: JPEG
- File size: < 120 KB (primary), < 100 KB (alternates)
- DPI: 72
- Color profile: sRGB

---

#### 3.2 Silk Camisole Top
**File**: `/public/images/garment-silk-camisole-primary.jpg`  
**Product ID**: "2"  
**Variants**:
- `/public/images/garment-silk-camisole-alt1.jpg` (detail of straps/neckline)
- `/public/images/garment-silk-camisole-alt2.jpg` (layered over another piece)

**Dimensions**: 500×600px (5:6)  
**Subject**:
- Primary: Camisole on dress form or figure, centered
- Shows: Delicate straps, drape, fabric sheen, length
- Color: Ivory, black, rose, or sage

**Lighting**:
- Soft directional light to show silk sheen
- Background: Charcoal or neutral gray

**Technical Specs**:
- Format: JPEG
- File size: < 120 KB (primary), < 100 KB (alternates)
- DPI: 72
- Color profile: sRGB

---

#### 3.3 High-Waist Trousers
**File**: `/public/images/garment-trousers-primary.jpg`  
**Product ID**: "3"  
**Variants**:
- `/public/images/garment-trousers-alt1.jpg` (back waist detail)
- `/public/images/garment-trousers-alt2.jpg` (worn/on figure with top)

**Dimensions**: 500×600px (5:6)  
**Subject**:
- Primary: Trousers on dress form from front, full length to hem
- Shows: Waist height, fit at hips, drape, leg proportions
- Color: Black, charcoal, navy, or cream

**Lighting**:
- Bright studio light
- Background: White or light gray to show silhouette

**Technical Specs**:
- Format: JPEG
- File size: < 120 KB (primary), < 100 KB (alternates)
- DPI: 72
- Color profile: sRGB

---

#### 3.4 Minimalist White Shirt
**File**: `/public/images/garment-white-shirt-primary.jpg`  
**Product ID**: "4"  
**Variants**:
- `/public/images/garment-white-shirt-alt1.jpg` (button/collar detail close-up)
- `/public/images/garment-white-shirt-alt2.jpg` (worn/tucked into trousers)

**Dimensions**: 500×600px (5:6)  
**Subject**:
- Primary: Shirt on dress form, front view
- Shows: Collar shape, button placement, fit through body, sleeve length
- Color: Crisp white

**Lighting**:
- Very bright, clean studio light
- Minimal shadows
- Background: Pure white or very light gray

**Technical Specs**:
- Format: JPEG
- File size: < 120 KB (primary), < 100 KB (alternates)
- DPI: 72
- Color profile: sRGB

---

#### 3.5 Leather Moto Jacket
**File**: `/public/images/garment-moto-jacket-primary.jpg`  
**Product ID**: "5"  
**Variants**:
- `/public/images/garment-moto-jacket-alt1.jpg` (detail of zipper/hardware)
- `/public/images/garment-moto-jacket-alt2.jpg` (worn on figure)

**Dimensions**: 500×600px (5:6)  
**Subject**:
- Primary: Jacket on dress form, three-quarter view
- Shows: Zipper, collar, sleeve details, body fit
- Color: Black leather (matte or slight sheen)

**Lighting**:
- Studio light emphasizing leather texture
- Slight specular highlight on leather to show finish
- Background: Charcoal or dark neutral

**Technical Specs**:
- Format: JPEG
- File size: < 120 KB (primary), < 100 KB (alternates)
- DPI: 72
- Color profile: sRGB

---

#### 3.6–3.15 Additional Garments
**Products**: IDs 6–15 (Cardigan, Denim Jeans, Silk Dress, Wool Coat, Linen Pants, Ballet Flats, Leather Belt, Cashmere Sweater, Striped Tee, Tailored Shorts)

**File naming convention**: `/public/images/garment-[product-name-lowercase-hyphenated]-primary.jpg`

**For each garment**:
- Primary image: 500×600px JPEG < 120 KB
- 2 alternative angles: 500×600px JPEG < 100 KB each
- Studio photography with consistent lighting style
- Background: Either pure white or charcoal (#0a0a0a)
- Shows: Full silhouette, construction details, fabric texture, fit

---

## 4. OUTFIT COMPOSITIONS — Atelier Workspace

### 4.1 Sample Outfit Images
**Location**: Used in outfit generation results, wardrobe cards  
**Usage**: Visual representation of complete 3–6 piece outfits

**Requirements**:
- Styled flat-lay or on-figure photography
- Shows 3–6 garments arranged as a complete outfit
- Includes: Tops, bottoms, outerwear (if applicable), shoes/accessories
- Color harmony: Demonstrates coordination (burgundy + ivory, charcoal + cream, etc.)

**Dimensions**: 600×800px (3:4 portrait) or 400×600px (2:3 portrait)

**Suggested Outfits** (examples for generation):
1. **Business Casual**: White shirt + charcoal trousers + linen blazer
2. **Weekend**: Striped tee + denim jeans + moto jacket + white sneakers
3. **Evening**: Silk dress + leather jacket + ballet flats
4. **Layered**: Camisole + cashmere sweater + wool coat

**Lighting**:
- Bright, even studio lighting
- Neutral background (white or charcoal)
- Shows color and styling relationships clearly

**Technical Specs**:
- Format: JPEG
- File size: < 200 KB per outfit
- DPI: 72
- Color profile: sRGB

---

## 5. WARDROBE ASSETS — Saved Looks & Thumbnails

### 5.1 Saved Look Card Thumbnails
**Location**: `src/components/features/SavedLookCard.tsx`  
**Usage**: 1:1 square thumbnails in wardrobe grid  
**Dimensions**: 300×300px (1:1 Square)

**Subject**:
- Generated from outfit compositions (above)
- Shows complete outfit as thumbnail
- Maintains color and styling clarity at small size

**Technical Specs**:
- Format: JPEG
- File size: < 100 KB
- DPI: 72
- Color profile: sRGB
- Auto-generated from outfit images above

---

### 5.2 Garment Alternative Thumbnails
**Location**: `src/components/features/GarmentAlternatives.tsx`  
**Usage**: Small grid of alternative garment options (80px width)  
**Dimensions**: 80×100px (4:5 ratio)

**Subject**:
- Cropped/scaled from primary garment images (3.1–3.15)
- Shows enough detail to identify garment
- Maintains color and silhouette clarity

**Technical Specs**:
- Format: JPEG
- File size: < 20 KB each
- DPI: 72
- Color profile: sRGB
- Auto-generated from primary product images

---

## 6. IMAGE GENERATION & INTEGRATION WORKFLOW

### Step 1: Generate Images
Generate all images according to specifications above.  
Organize in folder structure:
```
public/images/
├── hero-background.jpg
├── value-personalized.jpg
├── value-ai-powered.jpg
├── value-instant.jpg
├── garment-linen-blazer-primary.jpg
├── garment-linen-blazer-alt1.jpg
├── garment-linen-blazer-alt2.jpg
├── ... (remaining garments)
├── outfit-business-casual.jpg
├── outfit-weekend.jpg
├── outfit-evening.jpg
└── outfit-layered.jpg
```

### Step 2: Update Image References
Update the following files with new paths:

**File**: `src/components/sections/HeroSection.tsx`
```typescript
export const HERO_IMAGE = {
  src: '/public/images/hero-background.jpg',  // Update from SVG
  alt: 'Editorial studio scene: burgundy tailored coat with soft raking light on charcoal backdrop',
  width: 1920,
  height: 1080,
} as const;
```

**File**: `src/components/sections/ValuePropsSection.tsx`
```typescript
image: '/public/images/value-personalized.jpg',  // Update each
image: '/public/images/value-ai-powered.jpg',
image: '/public/images/value-instant.jpg',
```

**File**: `src/data/products.ts`
```typescript
// Update all product image URLs from Unsplash to local:
image: '/public/images/garment-linen-blazer-primary.jpg',
images: [
  '/public/images/garment-linen-blazer-primary.jpg',
  '/public/images/garment-linen-blazer-alt1.jpg',
  '/public/images/garment-linen-blazer-alt2.jpg',
],
```

### Step 3: Optimize & Validate
1. Run image optimization (ImageOptim, TinyPNG, etc.)
2. Test responsive loading at all breakpoints (375px, 768px, 1440px)
3. Verify lazy loading works for below-fold images
4. Check Core Web Vitals (LCP with optimized images)

### Step 4: Deploy
1. Ensure `/public/images/` folder is committed to git
2. Deploy to Vercel (auto-serves /public folder)
3. Verify images load correctly in production
4. Monitor image file sizes and loading performance

---

## 7. CINEMATIC AESTHETIC GUIDELINES

### Color Palette
- **Primary Background**: #0a0a0a (Charcoal)
- **Secondary Background**: #2D1D1D (Charcoal Medium)
- **Accent**: #58252D (Burgundy), #8B5A6E (Burgundy Light)
- **Highlights**: #F7F6F2 (Ivory)

### Lighting Style
- **Key Light**: Soft, directional (45° upper left or right)
- **Fill Light**: Minimal (preserve shadows and depth)
- **Rim/Accent Light**: Optional (subtle highlight on fabric/form)
- **Background Light**: Separate key light on background if visible

### Photography Style
- **Setting**: Clean studio environment
- **Styling**: Editorial, premium, luxury fashion
- **Mood**: Sophisticated, considered, unhurried
- **Contrast**: High (bright garments on dark, or vice versa)
- **Composition**: Centered, symmetrical (formal) or dynamic with negative space

### Avoid
- Busy backgrounds or clutter
- Warm golden lighting (too traditional)
- Saturated colors (cool, desaturated tones preferred)
- Casual/lifestyle photography
- People in frame (focus on garments)
- Over-processed or heavily filtered looks

---

## 8. FILE SIZE & OPTIMIZATION TARGETS

| Asset Type | Dimensions | Format | Target Size | Purpose |
|------------|-----------|--------|------------|---------|
| Hero | 1920×1080 | JPEG | < 300 KB | Homepage hero background |
| Value Prop | 400×400 | JPEG | < 150 KB | Homepage card images |
| Product Primary | 500×600 | JPEG | < 120 KB | Product card main image |
| Product Alt | 500×600 | JPEG | < 100 KB | Product detail/worn view |
| Outfit | 400–600px | JPEG | < 200 KB | Outfit composition |
| Thumbnail | 80–300px | JPEG | < 100 KB | Grid/alternative thumbnails |

**Optimization Tools**:
- ImageOptim (Mac)
- TinyPNG/TinyJPG (online)
- MozJPEG (command line)
- Squoosh (online)

**Target**: All images responsive, < 150 KB per asset, clean on retina displays.

---

## 9. DELIVERY INSTRUCTIONS

1. **Organize** all images in `/public/images/` folder
2. **Name** files according to convention (see Section 3 naming)
3. **Optimize** using tools above to target file sizes
4. **Verify** dimensions match specifications (use `identify` command or Finder Info)
5. **Test** in browser at multiple breakpoints (375px, 768px, 1440px)
6. **Commit** to git branch `claude/dazzling-einstein-mfdapm`
7. **Push** to trigger Vercel deployment
8. **Verify** all images load in production

---

**Note**: This manifest defines every visual asset required for production deployment. Once generated and integrated, the LINGUISTICS application will have authentic, high-quality photography matching the approved cinematic luxury aesthetic.

Generated: 2026-12-21
