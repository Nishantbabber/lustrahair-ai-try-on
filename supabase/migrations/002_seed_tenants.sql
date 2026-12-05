-- LustraHair — Phase 1B, Step 2A: Initial Tenant Seed Migration
--
-- Initial seed for the `tenants` table using the exact existing configurations
-- from `tenants/default.json` and `tenants/aurasalon.json`.
-- Rerunning this migration must NOT overwrite existing tenant configurations;
-- `ON CONFLICT (id) DO NOTHING` ensures existing rows are preserved untouched.

INSERT INTO tenants (id, config, config_version, is_active)
VALUES
  (
    'default',
    '{
    "id":  "default",
    "brandName":  "LustraHair",
    "logo":  {
                 "textFallback":  "LustraHair",
                 "path":  ""
             },
    "theme":  {
                  "primaryColor":  "#c4a574",
                  "primaryColorLight":  "#e8dcc8",
                  "backgroundColor":  "#faf8f5",
                  "backgroundColorDark":  "#f3efe8",
                  "textColor":  "#1a1816",
                  "surfaceColor":  "#ffffff",
                  "font":  "\"Georgia\", \"Times New Roman\", serif",
                  "borderRadius":  "8px",
                  "layout":  "luxury"
              },
    "copy":  {
                 "headline":  "See your next look before you buy.",
                 "subheadline":  "Upload a photo and discover how LustraHair premium styles look on you with AI-powered virtual try-on.",
                 "ctaText":  "Try It Now",
                 "consentText":  "I consent to uploading my photo for a virtual hairstyle preview. My photo is sent to a third-party AI provider for processing. The provider''s privacy and data policies apply.",
                 "consentCheckboxText":  "I consent to my photo being sent to a third-party AI provider to generate this virtual hairstyle preview. I understand that the provider''s own privacy and data policies may apply.",
                 "footerText":  "Premium human hair, personalized for you.",
                 "tryOnHeadline":  "Let''s start with you.",
                 "resultHeadline":  "Meet your new look."
             },
    "currency":  {
                     "symbol":  "$",
                     "code":  "USD",
                     "locale":  "en-US"
                 },
    "shades":  [
                   {
                       "aiInstruction":  "Natural deep black hair colour with subtle, healthy salon sheen",
                       "hex":  "#1a1410",
                       "name":  "Natural Black",
                       "id":  "natural-black",
                       "category":  "black"
                   },
                   {
                       "aiInstruction":  "Deep dimensional espresso brunette with dark chocolate undertones",
                       "hex":  "#3d2314",
                       "name":  "Espresso",
                       "id":  "espresso",
                       "category":  "brunette"
                   },
                   {
                       "aiInstruction":  "Rich warm chestnut brown hair colour with golden copper reflections",
                       "hex":  "#6b3a2a",
                       "name":  "Chestnut",
                       "id":  "chestnut",
                       "category":  "brunette"
                   },
                   {
                       "aiInstruction":  "Luminous warm honey blonde hair colour with multi-dimensional golden tones",
                       "hex":  "#c9a66b",
                       "name":  "Honey Blonde",
                       "id":  "honey-blonde",
                       "category":  "blonde"
                   }
               ],
    "featureFlags":  {
                         "emailCapture":  true,
                         "shareButton":  true
                     },
    "monthlyTryOnLimit":  500,
    "limits":  {
                   "perIpPerHour":  100
               },
    "styles":  [
                   {
                       "id":  "signature-waves",
                       "name":  "Signature Waves",
                       "category":  "Long Â· Wavy",
                       "length":  "22\"",
                       "description":  "Soft, effortless waves with natural movement.",
                       "referenceImage":  "/images/looks/signature-waves.png",
                       "previewImage":  "/images/looks/signature-waves.png",
                       "demoResultImage":  "/images/demo-results/signature-waves.jpg",
                       "aiInstruction":  "Transform the hair into long 22-inch soft loose waves with natural movement and body. The waves should be effortless and flowing, with subtle volume throughout.",
                       "stylistRecommendation":  "This look adds soft movement and volume while keeping the overall silhouette natural. Perfect for everyday elegance.",
                       "productId":  "product-signature-waves",
                       "productUrlTemplate":  "https://lustrahair.com/products/signature-waves?shade={shade}&utm_source=hair_tryon&utm_medium=ai_tool&utm_campaign={tenantId}_tryon",
                       "price":  249
                   },
                   {
                       "id":  "silk-straight",
                       "name":  "Silk Straight",
                       "category":  "Long Â· Straight",
                       "length":  "24\"",
                       "description":  "Sleek, polished length with a smooth finish.",
                       "referenceImage":  "/images/looks/silk-straight.png",
                       "previewImage":  "/images/looks/silk-straight.png",
                       "demoResultImage":  "/images/demo-results/silk-straight.jpg",
                       "aiInstruction":  "Transform the hair into long 24-inch sleek straight hair with a polished, smooth finish. The hair should fall smoothly with a glossy, salon-quality appearance.",
                       "stylistRecommendation":  "Silk straight creates a refined, polished look that frames the face beautifully. Ideal for a sophisticated, timeless style.",
                       "productId":  "product-silk-straight",
                       "productUrlTemplate":  "https://lustrahair.com/products/silk-straight?shade={shade}&utm_source=hair_tryon&utm_medium=ai_tool&utm_campaign={tenantId}_tryon",
                       "price":  269
                   },
                   {
                       "id":  "soft-layers",
                       "name":  "Soft Layers",
                       "category":  "Layered",
                       "length":  "20\"",
                       "description":  "Face-framing layers for natural-looking volume.",
                       "referenceImage":  "/images/looks/soft-layers.png",
                       "previewImage":  "/images/looks/soft-layers.png",
                       "demoResultImage":  "/images/demo-results/soft-layers.jpg",
                       "aiInstruction":  "Transform the hair into 20-inch layered cut with face-framing layers and natural-looking volume. The layers should be soft and blended for a lived-in feel.",
                       "stylistRecommendation":  "Soft layers add dimension and movement without overwhelming your features. A versatile choice that works for most face shapes.",
                       "productId":  "product-soft-layers",
                       "productUrlTemplate":  "https://lustrahair.com/products/soft-layers?shade={shade}&utm_source=hair_tryon&utm_medium=ai_tool&utm_campaign={tenantId}_tryon",
                       "price":  229
                   },
                   {
                       "id":  "modern-bob",
                       "name":  "Modern Bob",
                       "category":  "Short Â· Straight",
                       "length":  "12\"",
                       "description":  "A clean, contemporary bob with effortless shape.",
                       "referenceImage":  "/images/looks/modern-bob.png",
                       "previewImage":  "/images/looks/modern-bob.png",
                       "demoResultImage":  "/images/demo-results/modern-bob.jpg",
                       "aiInstruction":  "Transform the hair into a clean 12-inch contemporary bob with a blunt or slightly angled cut. The bob should have effortless shape and a modern, polished finish.",
                       "stylistRecommendation":  "The modern bob is bold yet refined. It draws attention to your jawline and neck, creating a striking, confident silhouette.",
                       "productId":  "product-modern-bob",
                       "productUrlTemplate":  "https://lustrahair.com/products/modern-bob?shade={shade}&utm_source=hair_tryon&utm_medium=ai_tool&utm_campaign={tenantId}_tryon",
                       "price":  199
                   },
                   {
                       "id":  "defined-curls",
                       "name":  "Defined Curls",
                       "category":  "Long Â· Curly",
                       "length":  "20\"",
                       "description":  "Full, defined curls with soft natural volume.",
                       "referenceImage":  "/images/looks/defined-curls.png",
                       "previewImage":  "/images/looks/defined-curls.png",
                       "demoResultImage":  "/images/demo-results/defined-curls.jpg",
                       "aiInstruction":  "Transform the hair into long 20-inch defined curls with soft natural volume. The curls should be bouncy, well-formed, and have realistic texture and shine.",
                       "stylistRecommendation":  "Defined curls bring warmth and personality to your look. This style celebrates natural texture with premium definition and bounce.",
                       "productId":  "product-defined-curls",
                       "productUrlTemplate":  "https://lustrahair.com/products/defined-curls?shade={shade}&utm_source=hair_tryon&utm_medium=ai_tool&utm_campaign={tenantId}_tryon",
                       "price":  259
                   },
                   {
                       "id":  "rich-brunette",
                       "name":  "Rich Brunette",
                       "category":  "Color",
                       "length":  "22\"",
                       "description":  "A dimensional espresso-brunette finish.",
                       "referenceImage":  "/images/looks/rich-brunette.png",
                       "previewImage":  "/images/looks/rich-brunette.png",
                       "demoResultImage":  "/images/demo-results/rich-brunette.jpg",
                       "aiInstruction":  "Transform the hair color to a rich dimensional espresso-brunette with subtle highlights and lowlights. Maintain the existing hairstyle but enhance with a luxurious multi-tonal brunette finish.",
                       "stylistRecommendation":  "Rich brunette adds depth and dimension to any style. The espresso tones create a warm, sophisticated look that complements most skin tones.",
                       "productId":  "product-rich-brunette",
                       "productUrlTemplate":  "https://lustrahair.com/products/rich-brunette?shade={shade}&utm_source=hair_tryon&utm_medium=ai_tool&utm_campaign={tenantId}_tryon",
                       "price":  239,
                       "colorOnly":  true,
                       "shadeIds":  [
                                        "espresso"
                                    ]
                   }
               ]
}
'::jsonb,
    1,
    TRUE
  ),
  (
    'aurasalon',
    '{
    "id":  "aurasalon",
    "brandName":  "Aura Salon & Studio",
    "logo":  {
                 "textFallback":  "Aura Salon",
                 "path":  ""
             },
    "theme":  {
                  "primaryColor":  "#0f5132",
                  "primaryColorLight":  "#d1e7dd",
                  "backgroundColor":  "#f8f9fa",
                  "backgroundColorDark":  "#eef1f4",
                  "textColor":  "#19201d",
                  "surfaceColor":  "#ffffff",
                  "font":  "system-ui, -apple-system, \"Segoe UI\", Roboto, sans-serif",
                  "borderRadius":  "12px",
                  "layout":  "modern"
              },
    "copy":  {
                 "headline":  "Transform your look before your appointment.",
                 "subheadline":  "Experience Aura''s signature salon cuts and color artistry on your own photo before you sit in the chair.",
                 "ctaText":  "Preview Your Aura",
                 "consentText":  "I consent to uploading my photo for a virtual hairstyle preview. My photo is sent to a third-party AI provider for processing. The provider''s privacy and data policies apply.",
                 "consentCheckboxText":  "I consent to my photo being sent to a third-party AI provider to generate this virtual hairstyle preview. I understand that the provider''s own privacy and data policies may apply.",
                 "footerText":  "Aura Studio â€” Modern Hair Artistry & Extensions.",
                 "tryOnHeadline":  "Upload your portrait",
                 "resultHeadline":  "Your personalized Aura transformation"
             },
    "currency":  {
                     "symbol":  "â‚¬",
                     "code":  "EUR",
                     "locale":  "de-DE"
                 },
    "shades":  [
                   {
                       "aiInstruction":  "Soft dimensional espresso brunette with rich cool undertones",
                       "hex":  "#3d2314",
                       "name":  "Soft Espresso",
                       "id":  "soft-espresso",
                       "category":  "brunette"
                   },
                   {
                       "aiInstruction":  "Vibrant salon-crafted warm copper red hair colour with natural amber glow",
                       "hex":  "#a84b32",
                       "name":  "Warm Copper",
                       "id":  "warm-copper",
                       "category":  "red"
                   },
                   {
                       "aiInstruction":  "High-lift cool ivory blonde hair colour with refined platinum brightness",
                       "hex":  "#e4d2b0",
                       "name":  "Ivory Blonde",
                       "id":  "ivory-blonde",
                       "category":  "blonde"
                   }
               ],
    "featureFlags":  {
                         "emailCapture":  true,
                         "shareButton":  false
                     },
    "monthlyTryOnLimit":  250,
    "limits":  {
                   "perIpPerHour":  5
               },
    "styles":  [
                   {
                       "id":  "signature-waves",
                       "name":  "Aura Hollywood Waves",
                       "category":  "Signature Â· Wavy",
                       "length":  "22\"",
                       "description":  "Lustrous salon-crafted cascading waves.",
                       "referenceImage":  "/images/looks/signature-waves.jpg",
                       "previewImage":  "/images/looks/signature-waves.jpg",
                       "demoResultImage":  "/images/demo-results/signature-waves.jpg",
                       "aiInstruction":  "Transform the hair into long 22-inch soft loose waves with natural movement and body. The waves should be effortless and flowing, with subtle volume throughout.",
                       "stylistRecommendation":  "Our signature wave blowout adds instant red-carpet glamour and body to your profile.",
                       "productId":  "aura-hollywood-waves",
                       "productUrlTemplate":  "https://aurasalon.example.com/book?service=hollywood-waves&shade={shade}&utm_source=hair_tryon&utm_medium=ai_tool&utm_campaign={tenantId}_tryon",
                       "price":  185
                   },
                   {
                       "id":  "modern-bob",
                       "name":  "Chic Parisian Bob",
                       "category":  "Precision Cut",
                       "length":  "12\"",
                       "description":  "Sharp, textured chin-length contemporary bob.",
                       "referenceImage":  "/images/looks/modern-bob.jpg",
                       "previewImage":  "/images/looks/modern-bob.jpg",
                       "demoResultImage":  "/images/demo-results/modern-bob.jpg",
                       "aiInstruction":  "Transform the hair into a clean 12-inch contemporary bob with a blunt or slightly angled cut. The bob should have effortless shape and a modern, polished finish.",
                       "stylistRecommendation":  "A bold, confidence-boosting cut that sculpts your cheekbones and neckline.",
                       "productId":  "aura-parisian-bob",
                       "productUrlTemplate":  "https://aurasalon.example.com/book?service=parisian-bob&shade={shade}&utm_source=hair_tryon&utm_medium=ai_tool&utm_campaign={tenantId}_tryon",
                       "price":  145
                   },
                   {
                       "id":  "rich-brunette",
                       "name":  "Velvet Brunette Gloss",
                       "category":  "Color Artistry",
                       "length":  "22\"",
                       "description":  "High-shine multi-dimensional gloss treatment.",
                       "referenceImage":  "/images/looks/rich-brunette.jpg",
                       "previewImage":  "/images/looks/rich-brunette.jpg",
                       "demoResultImage":  "/images/demo-results/rich-brunette.jpg",
                       "aiInstruction":  "Transform the hair color to a rich dimensional espresso-brunette with subtle highlights and lowlights. Maintain the existing hairstyle but enhance with a luxurious multi-tonal brunette finish.",
                       "stylistRecommendation":  "Infuses deep espresso undertones with glass-like light reflection.",
                       "productId":  "aura-velvet-brunette",
                       "productUrlTemplate":  "https://aurasalon.example.com/book?service=velvet-brunette&shade={shade}&utm_source=hair_tryon&utm_medium=ai_tool&utm_campaign={tenantId}_tryon",
                       "price":  165,
                       "colorOnly":  true,
                       "shadeIds":  [
                                        "soft-espresso"
                                    ]
                   }
               ]
}
'::jsonb,
    1,
    TRUE
  )
ON CONFLICT (id) DO NOTHING;
