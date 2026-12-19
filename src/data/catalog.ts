/**
 * Copied verbatim from ce_user_fe/src/data/products.ts: the storefront's catalog is the
 * single source for every product, price, rating and image in this dashboard.
 * Keep it identical to the storefront file; the seed (./seed.ts) only reads it.
 */
export interface ProductItem {
  id: string;
  name: string;
  category: string;
  categoryLabel: string;
  badge?: string;
  rating: string;
  reviews: number;
  craft: string;
  price: string;
  image: string;
  description: string;
  materials: string;
  dimensions: string;
  care: string;
}

export const THIS_WEEKS_EDIT_PRODUCTS: ProductItem[] = [
  {
    id: 'edit-1',
    name: 'Velvet Red Roses Crochet Bouquet',
    category: 'florals',
    categoryLabel: 'Crochet Florals',
    badge: 'Artisan Favorite',
    rating: '5.0',
    reviews: 48,
    craft: 'Hand-crocheted • Eternal Cotton Yarn Roses (9 Stems)',
    price: '₹1,690',
    image: '/images/red_roses_crochet_bouquet.jpeg',
    description:
      'Hand-crocheted petal by petal using velvety 100% combed cotton yarn, this 9-stem red rose bouquet stays in full bloom forever. Wrapped in kraft parchment with a satin ribbon.',
    materials: '100% Combed Cotton Yarn, Bendable Floral Wire Stems, Kraft Wrap',
    dimensions: 'Height: ~36 cm • Bouquet Width: ~22 cm',
    care: 'Dust gently with a soft dry brush or cool hairdryer on low.',
  },
  {
    id: 'edit-2',
    name: 'Potted Sunflower & Bumblebee Desk Bloom',
    category: 'home',
    categoryLabel: 'Home & Living',
    badge: 'Signature',
    rating: '4.9',
    reviews: 64,
    craft: 'Hand-crocheted • Everything Handmade Desk Pot',
    price: '₹950',
    image: '/images/potted_sunflower_bee_crochet_plant.jpeg',
    description:
      'A cheerful golden sunflower paired with a tiny hand-stitched bumblebee, nestled in a crocheted terracotta-toned pot.',
    materials: 'Soft Cotton-Acrylic Blend Yarn, Fiberfill, Weighted Pot Base',
    dimensions: 'Height: ~18 cm • Pot Diameter: ~8 cm',
    care: 'Spot clean lightly with a damp cloth; air dry completely.',
  },
  {
    id: 'edit-3',
    name: 'Brass Peacock Marigold Diya Platter',
    category: 'candles',
    categoryLabel: 'Candles & Festive',
    badge: 'Heritage',
    rating: '4.9',
    reviews: 39,
    craft: 'Handcrafted Metal • Peacock Tealight Stand & Diya',
    price: '₹1,350',
    image: '/images/brass_peacock_marigold_diya_stand.jpeg',
    description:
      'Inspired by traditional Indian temple lamps, this intricately detailed peacock tealight stand sits on a festive marigold-accented platter.',
    materials: 'Solid Antique-Finish Brass, Handcrafted Decorative Accents',
    dimensions: 'Platter Diameter: ~20 cm • Stand Height: ~16 cm',
    care: 'Wipe with a soft dry microfiber cloth after use.',
  },
  {
    id: 'edit-4',
    name: 'Sunflower Crochet Coasters Set',
    category: 'home',
    categoryLabel: 'Home & Living',
    badge: 'Set of 4',
    rating: '4.8',
    reviews: 52,
    craft: 'Hand-crocheted • 100% Cotton Yarn Coasters',
    price: '₹650',
    image: '/images/sunflower_crochet_coasters_set.jpeg',
    description:
      'Protect your wooden dining and coffee tables in artisan style with this set of 4 vibrant sunflower coasters.',
    materials: '100% Natural Cotton Yarn',
    dimensions: 'Diameter: ~11 cm each (Set of 4)',
    care: 'Hand wash gently in cold water with mild soap and dry flat.',
  },
  {
    id: 'edit-5',
    name: 'Chunky Knit Evil Eye Round Pillow Cushion',
    category: 'home',
    categoryLabel: 'Home & Living',
    badge: 'Popular',
    rating: '5.0',
    reviews: 71,
    craft: 'Hand-knitted • Chenille Nazar Sofa Cushion',
    price: '₹1,450',
    image: '/images/chunky_evil_eye_round_cushion.jpeg',
    description:
      'Ultra-plush chenille yarn meets traditional Nazar protection in this statement round throw cushion.',
    materials: 'Velvet Chenille Yarn, Hypoallergenic Poly-Fiberfill',
    dimensions: 'Diameter: ~38 cm • Thickness: ~12 cm',
    care: 'Spot clean with mild detergent or gentle hand wash.',
  },
  {
    id: 'edit-6',
    name: 'Multi-Color Knitted Lilies Bouquet',
    category: 'florals',
    categoryLabel: 'Crochet Florals',
    badge: 'Fresh Design',
    rating: '4.9',
    reviews: 33,
    craft: 'Handcrafted • Pastel Crochet Floral Stems',
    price: '₹1,750',
    image: '/images/colorful_crochet_lilies_bouquet.jpeg',
    description:
      'An uplifting arrangement of pastel pink, buttercream, and lavender lilies with sculpted leaves.',
    materials: 'Mercerized Cotton Yarn, Flexible Floral Wire',
    dimensions: 'Height: ~38 cm • 7 Handcrafted Stems',
    care: 'Dust lightly with a dry brush.',
  },
  {
    id: 'edit-7',
    name: 'Plush Amigurumi Pink Sea Turtle',
    category: 'home',
    categoryLabel: 'Home & Living',
    badge: 'Plushie',
    rating: '4.9',
    reviews: 44,
    craft: 'Handmade • Chenille Amigurumi Soft Toy',
    price: '₹890',
    image: '/images/pink_amigurumi_turtle_plushie.jpeg',
    description:
      'Crafted using traditional Japanese amigurumi crochet techniques with cloud-soft pastel pink chenille yarn.',
    materials: 'Baby-Soft Chenille Yarn, Safety Eyes, Poly-Fiberfill',
    dimensions: 'Length: ~19 cm • Width: ~15 cm',
    care: 'Hand wash gently in cold water and air dry.',
  },
  {
    id: 'edit-8',
    name: 'Snow-Frosted Pine Tree Soy Wax Candle',
    category: 'candles',
    categoryLabel: 'Candles & Festive',
    badge: 'Holiday Fir',
    rating: '4.8',
    reviews: 29,
    craft: 'Hand-poured • Winter Fir Candle on Ceramic Dish',
    price: '₹790',
    image: '/images/snow_frosted_pine_tree_candle.jpeg',
    description:
      'Hand-poured 100% natural soy wax sculpted into a snow-dusted pine tree, infused with crisp cedarwood and winter fir essential oils.',
    materials: '100% Natural Soy Wax, Cotton Wick, Essential Oil Blend',
    dimensions: 'Height: ~13 cm • Burn Time: ~25 hours',
    care: 'Place on a heat-resistant dish before lighting; trim wick to 5 mm.',
  },
  {
    id: 'edit-9',
    name: 'Rose & Lotus Floral Candle Gift Set',
    category: 'candles',
    categoryLabel: 'Candles & Festive',
    badge: 'Gift Box',
    rating: '5.0',
    reviews: 57,
    craft: 'Hand-poured • Soy Wax Botanical Trio in Box',
    price: '₹1,150',
    image: '/images/rose_lotus_floral_candle_gift_box.jpeg',
    description:
      'A curated keepsake gift box featuring intricately molded rose and lotus soy wax candles scented with delicate mogra and damask rose notes.',
    materials: 'Natural Soy & Beeswax Blend, Botanical Fragrance Oils',
    dimensions: 'Gift Box: 22 × 14 × 7 cm (Set of 3 Candles)',
    care: 'Store in a cool, dry place away from direct sunlight.',
  },
  {
    id: 'edit-10',
    name: 'Pink & White Daisy Crochet Bouquet',
    category: 'florals',
    categoryLabel: 'Crochet Florals',
    badge: 'Wild Bloom',
    rating: '4.9',
    reviews: 41,
    craft: 'Handcrafted • Wild Meadow Knitted Daisy Stems',
    price: '₹1,550',
    image: '/images/pink_white_daisy_crochet_bouquet.jpeg',
    description:
      'Breezy meadow daisies in blush pink and ivory white, hand-knitted with fine cotton yarn for crisp petal detail.',
    materials: '100% Combed Cotton Yarn, Coated Floral Wire',
    dimensions: 'Height: ~34 cm • 8 Stems',
    care: 'Dust gently with a dry cloth.',
  },
];

export const BEST_SELLER_PRODUCTS: ProductItem[] = [
  {
    id: 'bs-1',
    name: 'Sunflower & Mango Leaf Festive Toran',
    category: 'candles',
    categoryLabel: 'Festive & Decor',
    badge: 'Best Seller',
    rating: '5.0',
    reviews: 84,
    craft: 'Hand-crocheted • Doorway Bandhanwar with Bells',
    price: '₹1,950',
    image: '/images/sunflower_mango_leaf_toran.jpeg',
    description:
      'A traditional Indian doorway bandhanwar reimagined in durable, reusable crochet with bright sunflowers and brass bells.',
    materials: 'Cotton Yarn, Brass Bells, Wooden Beads',
    dimensions: 'Width: ~95 cm',
    care: 'Spot clean gently; store folded in a dry cotton pouch.',
  },
  {
    id: 'bs-2',
    name: 'Evil Eye Nazar Crochet Doorway Toran',
    category: 'home',
    categoryLabel: 'Home & Living',
    badge: 'Best Seller',
    rating: '4.9',
    reviews: 62,
    craft: 'Hand-knitted • Blue Nazar Hanging with Beads',
    price: '₹1,850',
    image: '/images/evil_eye_nazar_crochet_toran.jpeg',
    description:
      'Hand-knitted cobalt and ivory Nazar motifs strung together with artisanal beads.',
    materials: 'Cotton Yarn, Acrylic & Wooden Beads',
    dimensions: 'Width: ~92 cm',
    care: 'Dust lightly or spot clean with cold water.',
  },
  {
    id: 'bs-3',
    name: 'Amigurumi Arctic Penguin Plushie',
    category: 'home',
    categoryLabel: 'Home & Living',
    badge: 'Popular',
    rating: '4.9',
    reviews: 51,
    craft: 'Handmade • Chenille Yarn Amigurumi Toy',
    price: '₹850',
    image: '/images/amigurumi_crochet_penguin_plushie.jpeg',
    description:
      'An adorable, pocket-friendly Arctic penguin crocheted in velvety chenille yarn.',
    materials: 'Velvet Chenille Yarn, Poly-Fiberfill',
    dimensions: 'Height: ~16 cm',
    care: 'Hand wash gently and air dry.',
  },
  {
    id: 'bs-4',
    name: 'Hand-knitted Baby Cable Romper Set',
    category: 'home',
    categoryLabel: 'Heirloom Knits',
    badge: 'Heirloom',
    rating: '5.0',
    reviews: 37,
    craft: 'Handcrafted • Romper, Beanie & Booties Set',
    price: '₹2,450',
    image: '/images/cable_knit_baby_romper_set.jpeg',
    description:
      'Knitted with breathable, baby-safe organic cotton-merino blend in classic cable stitches.',
    materials: 'Baby-Soft Organic Cotton Blend, Coconut Shell Buttons',
    dimensions: 'Size: 0–6 Months',
    care: 'Gentle hand wash in cold water; dry flat.',
  },
  {
    id: 'bs-5',
    name: 'Pastel Pink & Lavender Tulips Bouquet',
    category: 'florals',
    categoryLabel: 'Crochet Florals',
    badge: 'Best Seller',
    rating: '4.9',
    reviews: 69,
    craft: 'Hand-crocheted • Spring Floral Stems Bouquet',
    price: '₹1,650',
    image: '/images/pastel_tulips_crochet_bouquet.jpeg',
    description:
      'Soft pastel pink and lavender tulip buds hand-crocheted to capture spring in full bloom.',
    materials: '100% Cotton Yarn, Bendable Stem Wire',
    dimensions: 'Height: ~35 cm • 9 Tulip Stems',
    care: 'Dust lightly with a soft dry brush.',
  },
  {
    id: 'bs-6',
    name: 'Crocheted Pocket Hug Hearts',
    category: 'home',
    categoryLabel: 'Gifts & Keepsakes',
    badge: 'Gift Favorite',
    rating: '5.0',
    reviews: 95,
    craft: 'Handmade • Plush Keepsake Cards for Loved Ones',
    price: '₹390',
    image: '/images/crocheted_pocket_hug_hearts.jpeg',
    description:
      'A tiny handmade crocheted heart mounted on a warm keepsake card.',
    materials: 'Cotton Yarn, Fiberfill, Textured Kraft Card',
    dimensions: 'Heart: ~5 cm • Card: 9 × 12 cm',
    care: 'Keep dry; spot clean if needed.',
  },
  {
    id: 'bs-7',
    name: 'Mini Floral Bouquet Bag Charm',
    category: 'florals',
    categoryLabel: 'Accessories',
    badge: 'Trending',
    rating: '4.8',
    reviews: 43,
    craft: 'Hand-crocheted • Purse Charm Keychain',
    price: '₹520',
    image: '/images/mini_floral_bouquet_bag_charm.jpeg',
    description:
      'Clip a tiny handcrafted bouquet onto your tote bag, backpack, or keys.',
    materials: 'Fine Cotton Yarn, Metal Keychain Clasp',
    dimensions: 'Length: ~12 cm',
    care: 'Spot clean gently.',
  },
  {
    id: 'bs-8',
    name: 'Sunflower & Leaf Charm Keychain',
    category: 'florals',
    categoryLabel: 'Accessories',
    badge: 'Everyday Joy',
    rating: '4.9',
    reviews: 58,
    craft: 'Handcrafted • Cotton Yarn Flower Keychain',
    price: '₹450',
    image: '/images/sunflower_leaf_charm_keychain.jpeg',
    description:
      'Brighten your everyday keys or handbag with a hand-crocheted miniature sunflower.',
    materials: '100% Cotton Yarn, Sturdy Metal Ring',
    dimensions: 'Diameter: ~6.5 cm',
    care: 'Spot clean with mild soap and cold water.',
  },
  {
    id: 'bs-9',
    name: 'Wrapped Single-Stem Red Crochet Rose',
    category: 'florals',
    categoryLabel: 'Crochet Florals',
    badge: 'Classic Gift',
    rating: '5.0',
    reviews: 77,
    craft: 'Hand-crocheted • Individually Gift Wrapped Rose',
    price: '₹490',
    image: '/images/wrapped_single_stem_crochet_rose.jpeg',
    description:
      'A single crimson crocheted rose with sculpted leaves, individually wrapped in boutique paper.',
    materials: 'Cotton Yarn, Floral Wire, Boutique Kraft Wrap',
    dimensions: 'Height: ~32 cm',
    care: 'Dust gently with a soft brush.',
  },
  {
    id: 'bs-10',
    name: 'Festive Christmas Sculpted Candle Set',
    category: 'candles',
    categoryLabel: 'Candles & Festive',
    badge: 'Seasonal',
    rating: '4.9',
    reviews: 34,
    craft: 'Hand-poured • Soy Wax Holiday Figurine Candles',
    price: '₹1,590',
    image: '/images/festive_christmas_sculpted_candles_set.jpeg',
    description:
      'A festive trio of hand-poured sculpted soy wax candles with warm spiced vanilla and cinnamon notes.',
    materials: '100% Natural Soy Wax, Cotton Wicks, Essential Oils',
    dimensions: 'Set of 3 Sculpted Candles',
    care: 'Burn on a heat-safe coaster; trim wicks before lighting.',
  },
];

export const ALL_CATALOG_PRODUCTS: ProductItem[] = [
  ...THIS_WEEKS_EDIT_PRODUCTS,
  ...BEST_SELLER_PRODUCTS,
];

export function getProductById(id: string): ProductItem | null {
  return ALL_CATALOG_PRODUCTS.find((product) => product.id === id) || null;
}

export function getRelatedProducts(currentProduct: ProductItem | null, limit = 4): ProductItem[] {
  if (!currentProduct) return ALL_CATALOG_PRODUCTS.slice(0, limit);
  const sameCategory = ALL_CATALOG_PRODUCTS.filter(
    (p) => p.id !== currentProduct.id && p.category === currentProduct.category
  );
  const others = ALL_CATALOG_PRODUCTS.filter(
    (p) => p.id !== currentProduct.id && p.category !== currentProduct.category
  );
  return [...sameCategory, ...others].slice(0, limit);
}
