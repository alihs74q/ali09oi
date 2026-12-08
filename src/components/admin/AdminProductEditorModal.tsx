import React, { useState, useEffect } from 'react';
import { CoffeeItem, MainCategory } from '../../types';
import { useProducts } from '../../context/ProductContext';
import { useCurrency } from '../../context/CurrencyContext';
import { 
  X, 
  Save, 
  Sparkles, 
  Image as ImageIcon, 
  Upload, 
  Plus, 
  Trash2, 
  Flame, 
  Eye, 
  Check, 
  Coffee, 
  Snowflake,
  Layers,
  DollarSign,
  Zap,
  Tag
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface AdminProductEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  productToEdit?: CoffeeItem | null;
  onSaved?: (product: CoffeeItem) => void;
}

// Preset photo gallery of authentic Oliva extracted web assets for 1-click selection
const PRESET_OLIVA_IMAGES = [
  { name: 'Oliva Signature Frappe', url: 'https://www.olivacafe.fun/assets/OlivaFrappe-x4VXaEOn.webp' },
  { name: 'Toffee Nut Frappe', url: 'https://www.olivacafe.fun/assets/ToffeeNutFrappe-BLr-K8gQ.webp' },
  { name: 'Vanilla Frappe', url: 'https://www.olivacafe.fun/assets/VanillaFrappe-C-wH1R_2.webp' },
  { name: 'Caramel Frappe', url: 'https://www.olivacafe.fun/assets/CaramelFrappe-C-x845e6.webp' },
  { name: 'Mocha Frappe', url: 'https://www.olivacafe.fun/assets/MochaFrappe-D0fEa08k.webp' },
  { name: 'Oliva Milkshake', url: 'https://www.olivacafe.fun/assets/OlivaMilkshake-B_Qo1_x6.webp' },
  { name: 'Oreo Milkshake', url: 'https://www.olivacafe.fun/assets/OreoMilkshake-DF-X_2f0.webp' },
  { name: 'Lotus Milkshake', url: 'https://www.olivacafe.fun/assets/LotusMilkshake-CqQ8eW2L.webp' },
  { name: 'Strawberry Milkshake', url: 'https://www.olivacafe.fun/assets/StrawberryMilkshake-CVp6V6z2.webp' },
  { name: 'Iced Spanish Latte', url: 'https://www.olivacafe.fun/assets/SpanishLatte-C0Xk8v4L.webp' },
  { name: 'Iced Matcha Latte', url: 'https://www.olivacafe.fun/assets/MatchaLatte-BV-1W6p2.webp' },
  { name: 'Cold Brew Reserva', url: 'https://www.olivacafe.fun/assets/ColdBrew-D9o8u0wQ.webp' },
  { name: 'Tropical Mojito', url: 'https://www.olivacafe.fun/assets/TropicalMojito-C8xX6v3L.webp' },
  { name: 'San Sebastian Cake', url: 'https://www.olivacafe.fun/assets/SanSebastian-B3bX6v4Q.webp' },
  { name: 'Tiramisu Artigianale', url: 'https://www.olivacafe.fun/assets/Tiramisu-D5v8u9wL.webp' },
  { name: 'Pistachio Croissant', url: 'https://www.olivacafe.fun/assets/CroissantPistachio-C8o9u0wP.webp' },
  { name: 'Truffle Focaccia Panini', url: 'https://www.olivacafe.fun/assets/TrufflePanini-B7xX6v9L.webp' },
  { name: 'Greek Honey Yogurt Bowl', url: 'https://www.olivacafe.fun/assets/GreekYogurt-D1f8u0wX.webp' },
  { name: 'Court Edition Shisha', url: 'https://www.olivacafe.fun/assets/ShishaCourt-C5o9u1wK.webp' },
];

const CATEGORIES: MainCategory[] = [
  'Cold Drinks',
  'Hot Drinks',
  'Desserts',
  'Sandwiches',
  'Yogurt',
  'Shisha',
];

export const AdminProductEditorModal: React.FC<AdminProductEditorModalProps> = ({
  isOpen,
  onClose,
  productToEdit,
  onSaved,
}) => {
  const { addProduct, updateProduct } = useProducts();
  const { formatPrice, rate } = useCurrency();

  // Form State
  const [name, setName] = useState('');
  const [italianName, setItalianName] = useState('');
  const [category, setCategory] = useState<MainCategory>('Cold Drinks');
  const [subCategory, setSubCategory] = useState('frappes');
  const [italianSubCategory, setItalianSubCategory] = useState('Creazioni Speciali');
  const [price, setPrice] = useState<number>(6.50);
  const [originalPrice, setOriginalPrice] = useState<number | undefined>(undefined);
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');
  const [temperature, setTemperature] = useState<'Iced' | 'Hot' | 'Frozen'>('Iced');
  const [ingredients, setIngredients] = useState('');
  const [popular, setPopular] = useState(false);
  const [isNew, setIsNew] = useState(false);

  // Nutrition state (every single macro editable!)
  const [calories, setCalories] = useState<number>(220);
  const [protein, setProtein] = useState<number>(14);
  const [carbs, setCarbs] = useState<number>(28);
  const [fat, setFat] = useState<number>(6);
  const [sugar, setSugar] = useState<number>(18);
  const [fiber, setFiber] = useState<number>(2);
  const [caffeine, setCaffeine] = useState<number>(120);
  const [micronutrientsStr, setMicronutrientsStr] = useState('Antioxidants, Potassium, Vitamin B12');

  const [activeTab, setActiveTab] = useState<'general' | 'nutrition' | 'image-gallery' | 'preview'>('general');
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Load product data when opened or changed
  useEffect(() => {
    if (productToEdit) {
      setName(productToEdit.name || '');
      setItalianName(productToEdit.italianName || '');
      setCategory(productToEdit.category || 'Cold Drinks');
      setSubCategory(productToEdit.subCategory || 'frappes');
      setItalianSubCategory(productToEdit.italianSubCategory || '');
      setPrice(productToEdit.price || 6.00);
      setOriginalPrice(productToEdit.originalPrice);
      setDescription(productToEdit.description || '');
      setImage(productToEdit.image || '');
      setTemperature(productToEdit.temperature || 'Iced');
      setIngredients(productToEdit.ingredients || '');
      setPopular(Boolean(productToEdit.popular));
      setIsNew(Boolean(productToEdit.isNew));

      const nut = productToEdit.nutrition;
      setCalories(productToEdit.calories || nut?.calories || 200);
      setProtein(nut?.protein ?? 12);
      setCarbs(nut?.carbs ?? 24);
      setFat(nut?.fat ?? 5);
      setSugar(nut?.sugar ?? 15);
      setFiber(nut?.fiber ?? 2);
      setCaffeine(nut?.caffeine ?? 100);
      setMicronutrientsStr(nut?.micronutrients ? nut.micronutrients.join(', ') : 'Antioxidants, Vitamin B12');
    } else {
      // New Product default
      setName('');
      setItalianName('');
      setCategory('Cold Drinks');
      setSubCategory('frappes');
      setItalianSubCategory('Selezione Speciale');
      setPrice(6.50);
      setOriginalPrice(undefined);
      setDescription('Signature handcrafted creation with specialty roast and organic ingredients.');
      setImage('https://www.olivacafe.fun/assets/OlivaFrappe-x4VXaEOn.webp');
      setTemperature('Iced');
      setIngredients('Espresso + steamed oat milk + natural raw honey + crushed ice');
      setPopular(true);
      setIsNew(true);

      setCalories(220);
      setProtein(14);
      setCarbs(26);
      setFat(6);
      setSugar(16);
      setFiber(2);
      setCaffeine(120);
      setMicronutrientsStr('Antioxidants, Potassium, Vitamin B12');
    }
  }, [productToEdit, isOpen]);

  // Handle local file image upload
  const handleImageFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          setImage(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const micronutrients = micronutrientsStr
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const detailedIngredients = ingredients
      .split('+')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload: Omit<CoffeeItem, 'id'> & { id?: string } = {
      name: name.trim(),
      italianName: italianName.trim() || name.trim(),
      category,
      subCategory: subCategory.trim() || 'specialty',
      italianSubCategory: italianSubCategory.trim() || 'Selezione Speciale',
      price: Number(price) || 0,
      originalPrice: originalPrice ? Number(originalPrice) : undefined,
      description: description.trim(),
      image: image.trim() || 'https://www.olivacafe.fun/assets/OlivaFrappe-x4VXaEOn.webp',
      temperature,
      ingredients: ingredients.trim(),
      detailedIngredients,
      popular,
      isNew,
      calories: Number(calories),
      nutrition: {
        calories: Number(calories),
        protein: Number(protein),
        carbs: Number(carbs),
        fat: Number(fat),
        sugar: Number(sugar),
        fiber: Number(fiber),
        caffeine: Number(caffeine),
        micronutrients,
      },
    };

    let savedItem: CoffeeItem;
    if (productToEdit) {
      updateProduct(productToEdit.id, payload);
      savedItem = { ...productToEdit, ...payload };
    } else {
      savedItem = addProduct(payload);
    }

    setSaveSuccess(true);
    setTimeout(() => {
      setSaveSuccess(false);
      onSaved?.(savedItem);
      onClose();
    }, 400);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-[#3B2219]/60 backdrop-blur-sm cursor-pointer"
      />

      {/* Modal Container */}
      <motion.div
        initial={{ scale: 0.95, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 20 }}
        className="relative z-10 w-full max-w-4xl bg-[#FAF7F2] rounded-3xl shadow-2xl border border-[#3B2219]/15 overflow-hidden flex flex-col max-h-[92vh]"
      >
        {/* Header Bar */}
        <div className="p-5 sm:p-6 border-b border-[#3B2219]/10 flex items-center justify-between bg-white/70 backdrop-blur-xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#3B2219] text-white flex items-center justify-center shadow-xs">
              <Sparkles className="w-5 h-5 text-[#D4AF37]" />
            </div>
            <div>
              <h3 className="font-geo text-lg sm:text-xl font-black text-[#3B2219] uppercase tracking-tight">
                {productToEdit ? `Edit: ${productToEdit.name}` : 'Add New Product'}
              </h3>
              <p className="font-geo text-xs text-[#3B2219]/60">
                Instant live synchronization • All changes apply immediately
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-[#3B2219]/60 hover:text-[#3B2219] hover:bg-[#3B2219]/10 rounded-full transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-[#3B2219]/10 px-6 bg-[#FAF7F2] gap-2 overflow-x-auto no-scrollbar pt-2">
          {[
            { id: 'general', label: '1. General Info & Pricing', icon: Coffee },
            { id: 'nutrition', label: '2. Nutrition, Macros & Carbs', icon: Flame },
            { id: 'image-gallery', label: '3. Image & Assets', icon: ImageIcon },
            { id: 'preview', label: '4. Live Preview', icon: Eye },
          ].map((tab) => {
            const Icon = tab.icon;
            const isTabActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-3 px-4 font-geo text-xs font-bold uppercase tracking-wider flex items-center gap-2 border-b-2 transition-all whitespace-nowrap cursor-pointer ${
                  isTabActive
                    ? 'border-[#3B2219] text-[#3B2219] bg-white/50 rounded-t-xl'
                    : 'border-transparent text-[#3B2219]/60 hover:text-[#3B2219]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Form Body */}
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6">
          {/* TAB 1: General Info */}
          {activeTab === 'general' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-geo font-bold text-xs uppercase tracking-wider text-[#3B2219] mb-1">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Toffee Nut Frappe"
                    className="w-full px-3.5 py-2.5 bg-white rounded-xl border border-[#3B2219]/20 font-geo text-sm focus:ring-2 focus:ring-[#3B2219] focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-geo font-bold text-xs uppercase tracking-wider text-[#3B2219] mb-1">
                    Italian Name (Menu Subtitle)
                  </label>
                  <input
                    type="text"
                    value={italianName}
                    onChange={(e) => setItalianName(e.target.value)}
                    placeholder="e.g. Frappé al Toffee & Nocciola"
                    className="w-full px-3.5 py-2.5 bg-white rounded-xl border border-[#3B2219]/20 font-geo text-sm focus:ring-2 focus:ring-[#3B2219] focus:outline-hidden font-script text-base text-[#A77958]"
                  />
                </div>
              </div>

              {/* Category & Subcategory */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-geo font-bold text-xs uppercase tracking-wider text-[#3B2219] mb-1">
                    Main Category *
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as MainCategory)}
                    className="w-full px-3.5 py-2.5 bg-white rounded-xl border border-[#3B2219]/20 font-geo text-sm focus:ring-2 focus:ring-[#3B2219] focus:outline-hidden cursor-pointer"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-geo font-bold text-xs uppercase tracking-wider text-[#3B2219] mb-1">
                    Subcategory Tag
                  </label>
                  <input
                    type="text"
                    value={subCategory}
                    onChange={(e) => setSubCategory(e.target.value)}
                    placeholder="e.g. frappes, milkshakes, iced-coffee"
                    className="w-full px-3.5 py-2.5 bg-white rounded-xl border border-[#3B2219]/20 font-geo text-sm focus:ring-2 focus:ring-[#3B2219] focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-geo font-bold text-xs uppercase tracking-wider text-[#3B2219] mb-1">
                    Italian Tagline
                  </label>
                  <input
                    type="text"
                    value={italianSubCategory}
                    onChange={(e) => setItalianSubCategory(e.target.value)}
                    placeholder="e.g. Creazioni Speciali"
                    className="w-full px-3.5 py-2.5 bg-white rounded-xl border border-[#3B2219]/20 font-geo text-sm focus:ring-2 focus:ring-[#3B2219] focus:outline-hidden"
                  />
                </div>
              </div>

              {/* Pricing & Temperature */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-geo font-bold text-xs uppercase tracking-wider text-[#3B2219] mb-1 flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      <DollarSign className="w-3.5 h-3.5 text-[#3D4A2B]" />
                      <span>Price ($) *</span>
                    </span>
                    <span className="text-[10px] text-[#A77958] font-bold">
                      ≈ {Math.round(price * rate).toLocaleString()} LBP
                    </span>
                  </label>
                  <input
                    type="number"
                    step="0.10"
                    min="0"
                    required
                    value={price}
                    onChange={(e) => setPrice(parseFloat(e.target.value) || 0)}
                    className="w-full px-3.5 py-2.5 bg-white rounded-xl border border-[#3B2219]/20 font-geo text-sm font-black text-[#A77958] focus:ring-2 focus:ring-[#3B2219] focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-geo font-bold text-xs uppercase tracking-wider text-[#3B2219] mb-1 flex items-center justify-between">
                    <span>Original Price ($) (Sale)</span>
                    {originalPrice ? (
                      <span className="text-[10px] text-[#3B2219]/50 font-bold">
                        ≈ {Math.round(originalPrice * rate).toLocaleString()} LBP
                      </span>
                    ) : null}
                  </label>
                  <input
                    type="number"
                    step="0.10"
                    min="0"
                    value={originalPrice ?? ''}
                    onChange={(e) => setOriginalPrice(e.target.value ? parseFloat(e.target.value) : undefined)}
                    placeholder="e.g. 7.50"
                    className="w-full px-3.5 py-2.5 bg-white rounded-xl border border-[#3B2219]/20 font-geo text-sm focus:ring-2 focus:ring-[#3B2219] focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-geo font-bold text-xs uppercase tracking-wider text-[#3B2219] mb-1">
                    Serving Temperature
                  </label>
                  <select
                    value={temperature}
                    onChange={(e) => setTemperature(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 bg-white rounded-xl border border-[#3B2219]/20 font-geo text-sm focus:ring-2 focus:ring-[#3B2219] focus:outline-hidden cursor-pointer"
                  >
                    <option value="Iced">Iced / Chilled</option>
                    <option value="Frozen">Frozen / Blended</option>
                    <option value="Hot">Hot / Steamed</option>
                  </select>
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block font-geo font-bold text-xs uppercase tracking-wider text-[#3B2219] mb-1">
                  Product Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Rich artisan description with notes on origin, court inspiration, and flavour profile..."
                  className="w-full px-3.5 py-2.5 bg-white rounded-xl border border-[#3B2219]/20 font-geo text-sm focus:ring-2 focus:ring-[#3B2219] focus:outline-hidden"
                />
              </div>

              {/* Ingredients string */}
              <div>
                <label className="block font-geo font-bold text-xs uppercase tracking-wider text-[#3B2219] mb-1">
                  Ingredients Formula (Use + between ingredients)
                </label>
                <input
                  type="text"
                  value={ingredients}
                  onChange={(e) => setIngredients(e.target.value)}
                  placeholder="e.g. Espresso + oat milk + caramel drizzle + sculpted ice"
                  className="w-full px-3.5 py-2.5 bg-white rounded-xl border border-[#3B2219]/20 font-geo text-sm focus:ring-2 focus:ring-[#3B2219] focus:outline-hidden"
                />
                <span className="text-[11px] text-[#3B2219]/60 mt-1 block">
                  Tip: Use '+' to automatically generate interactive ingredient tags in the product modal.
                </span>
              </div>

              {/* Badges */}
              <div className="flex flex-wrap items-center gap-6 pt-2">
                <label className="flex items-center gap-2.5 cursor-pointer font-geo text-xs font-bold uppercase text-[#3B2219]">
                  <input
                    type="checkbox"
                    checked={popular}
                    onChange={(e) => setPopular(e.target.checked)}
                    className="w-4 h-4 rounded-sm text-[#3B2219] accent-[#3B2219]"
                  />
                  <span>Mark as Popular / Bestseller</span>
                </label>

                <label className="flex items-center gap-2.5 cursor-pointer font-geo text-xs font-bold uppercase text-[#3B2219]">
                  <input
                    type="checkbox"
                    checked={isNew}
                    onChange={(e) => setIsNew(e.target.checked)}
                    className="w-4 h-4 rounded-sm text-[#3D4A2B] accent-[#3D4A2B]"
                  />
                  <span>Mark as New Arrival</span>
                </label>
              </div>
            </div>
          )}

          {/* TAB 2: Nutrition, Macros & Carbs */}
          {activeTab === 'nutrition' && (
            <div className="space-y-6">
              <div className="p-4 rounded-2xl bg-[#3D4A2B]/10 border border-[#3D4A2B]/20 flex items-center gap-3">
                <Flame className="w-6 h-6 text-[#3D4A2B] shrink-0" />
                <div>
                  <h4 className="font-geo font-black text-xs uppercase tracking-wider text-[#3D4A2B]">
                    Court & Athletic Nutritional Engine
                  </h4>
                  <p className="font-geo text-[11px] text-[#3B2219]/70 mt-0.5">
                    Modify calories, carbs, protein, fat, and caffeine levels. Values instantly recalculate in the 3D HUD and Product Anatomy breakdown.
                  </p>
                </div>
              </div>

              {/* Macro Inputs Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {/* Calories */}
                <div className="bg-white p-3.5 rounded-2xl border border-[#3B2219]/15 shadow-2xs">
                  <label className="block font-geo font-black text-xs uppercase text-[#3B2219] mb-1">
                    Calories (Kcal)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={calories}
                    onChange={(e) => setCalories(parseInt(e.target.value) || 0)}
                    className="w-full py-1 font-geo text-xl font-black text-[#3B2219] focus:outline-hidden border-b border-[#3B2219]/20"
                  />
                  <span className="text-[10px] text-[#3B2219]/50 block mt-1">Total energy</span>
                </div>

                {/* Carbs */}
                <div className="bg-white p-3.5 rounded-2xl border border-[#3B2219]/15 shadow-2xs">
                  <label className="block font-geo font-black text-xs uppercase text-[#3B2219] mb-1">
                    Carbs (g)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={carbs}
                    onChange={(e) => setCarbs(parseInt(e.target.value) || 0)}
                    className="w-full py-1 font-geo text-xl font-black text-[#A77958] focus:outline-hidden border-b border-[#3B2219]/20"
                  />
                  <span className="text-[10px] text-[#3B2219]/50 block mt-1">Carbohydrates</span>
                </div>

                {/* Protein */}
                <div className="bg-white p-3.5 rounded-2xl border border-[#3B2219]/15 shadow-2xs">
                  <label className="block font-geo font-black text-xs uppercase text-[#3B2219] mb-1">
                    Protein (g)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={protein}
                    onChange={(e) => setProtein(parseInt(e.target.value) || 0)}
                    className="w-full py-1 font-geo text-xl font-black text-[#3D4A2B] focus:outline-hidden border-b border-[#3B2219]/20"
                  />
                  <span className="text-[10px] text-[#3B2219]/50 block mt-1">Muscle support</span>
                </div>

                {/* Fat */}
                <div className="bg-white p-3.5 rounded-2xl border border-[#3B2219]/15 shadow-2xs">
                  <label className="block font-geo font-black text-xs uppercase text-[#3B2219] mb-1">
                    Total Fat (g)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={fat}
                    onChange={(e) => setFat(parseInt(e.target.value) || 0)}
                    className="w-full py-1 font-geo text-xl font-black text-[#3B2219] focus:outline-hidden border-b border-[#3B2219]/20"
                  />
                  <span className="text-[10px] text-[#3B2219]/50 block mt-1">Lipids</span>
                </div>

                {/* Sugar */}
                <div className="bg-white p-3.5 rounded-2xl border border-[#3B2219]/15 shadow-2xs">
                  <label className="block font-geo font-black text-xs uppercase text-[#3B2219] mb-1">
                    Sugar (g)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={sugar}
                    onChange={(e) => setSugar(parseInt(e.target.value) || 0)}
                    className="w-full py-1 font-geo text-xl font-black text-[#3B2219] focus:outline-hidden border-b border-[#3B2219]/20"
                  />
                  <span className="text-[10px] text-[#3B2219]/50 block mt-1">Natural & added</span>
                </div>

                {/* Fiber */}
                <div className="bg-white p-3.5 rounded-2xl border border-[#3B2219]/15 shadow-2xs">
                  <label className="block font-geo font-black text-xs uppercase text-[#3B2219] mb-1">
                    Fiber (g)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={fiber}
                    onChange={(e) => setFiber(parseInt(e.target.value) || 0)}
                    className="w-full py-1 font-geo text-xl font-black text-[#3D4A2B] focus:outline-hidden border-b border-[#3B2219]/20"
                  />
                  <span className="text-[10px] text-[#3B2219]/50 block mt-1">Dietary fiber</span>
                </div>

                {/* Caffeine */}
                <div className="bg-white p-3.5 rounded-2xl border border-[#3B2219]/15 shadow-2xs">
                  <label className="block font-geo font-black text-xs uppercase text-[#3B2219] mb-1 flex items-center gap-1">
                    <Zap className="w-3.5 h-3.5 text-amber-600" />
                    <span>Caffeine (mg)</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={caffeine}
                    onChange={(e) => setCaffeine(parseInt(e.target.value) || 0)}
                    className="w-full py-1 font-geo text-xl font-black text-amber-700 focus:outline-hidden border-b border-[#3B2219]/20"
                  />
                  <span className="text-[10px] text-[#3B2219]/50 block mt-1">Stimulant potency</span>
                </div>
              </div>

              {/* Micronutrients */}
              <div>
                <label className="block font-geo font-bold text-xs uppercase tracking-wider text-[#3B2219] mb-1">
                  Key Micronutrients & Vitamins (Comma separated)
                </label>
                <input
                  type="text"
                  value={micronutrientsStr}
                  onChange={(e) => setMicronutrientsStr(e.target.value)}
                  placeholder="e.g. Antioxidants, Potassium, Vitamin B12, Magnesium, Zinc"
                  className="w-full px-3.5 py-2.5 bg-white rounded-xl border border-[#3B2219]/20 font-geo text-sm focus:ring-2 focus:ring-[#3B2219] focus:outline-hidden"
                />
              </div>
            </div>
          )}

          {/* TAB 3: Image & Assets */}
          {activeTab === 'image-gallery' && (
            <div className="space-y-6">
              {/* Direct Image URL & Local Upload */}
              <div className="bg-white p-4 rounded-2xl border border-[#3B2219]/15 space-y-3">
                <label className="block font-geo font-bold text-xs uppercase tracking-wider text-[#3B2219]">
                  Product Image URL or Upload
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={image}
                    onChange={(e) => setImage(e.target.value)}
                    placeholder="https://... or select from presets below"
                    className="flex-1 px-3.5 py-2 bg-[#FAF7F2] rounded-xl border border-[#3B2219]/20 font-geo text-xs focus:ring-2 focus:ring-[#3B2219] focus:outline-hidden"
                  />
                  <label className="px-4 py-2 bg-[#3B2219] text-white rounded-xl font-geo text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer hover:bg-[#27140e] transition-colors shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload File</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* 1-Click Preset Gallery from Real Oliva Assets */}
              <div>
                <h4 className="font-geo font-bold text-xs uppercase tracking-wider text-[#3B2219] mb-3 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#A77958]" />
                  <span>1-Click Preset Assets from Oliva Menu</span>
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3 max-h-60 overflow-y-auto p-1">
                  {PRESET_OLIVA_IMAGES.map((preset) => {
                    const isSelected = image === preset.url;
                    return (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => setImage(preset.url)}
                        className={`p-2 rounded-2xl border flex flex-col items-center text-center transition-all cursor-pointer group ${
                          isSelected
                            ? 'border-[#3B2219] bg-[#EFEAE1] ring-2 ring-[#3B2219]'
                            : 'border-[#3B2219]/10 bg-white hover:border-[#3B2219]/30 hover:bg-[#FAF7F2]'
                        }`}
                      >
                        <div className="w-16 h-16 relative flex items-center justify-center mb-1">
                          <img
                            src={preset.url}
                            alt={preset.name}
                            className="max-h-full max-w-full object-contain filter drop-shadow-sm group-hover:scale-105 transition-transform"
                          />
                        </div>
                        <span className="font-geo text-[10px] font-bold text-[#3B2219] line-clamp-1">
                          {preset.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: Live Preview */}
          {activeTab === 'preview' && (
            <div className="flex flex-col items-center justify-center p-4">
              <span className="font-geo text-xs font-bold uppercase tracking-widest text-[#3B2219]/60 mb-4">
                Interactive Live Card Preview
              </span>

              {/* Preview Card */}
              <div className="w-72 bg-[#FAF7F2] rounded-3xl p-5 border border-[#3B2219]/15 shadow-xl flex flex-col items-center text-center relative overflow-hidden">
                {/* Tag pill */}
                <span className="absolute top-4 left-4 bg-[#3D4A2B] text-white text-[9px] font-geo font-black px-2.5 py-0.5 rounded-full uppercase">
                  {temperature} • {calories} Kcal
                </span>

                {/* Floating Image */}
                <div className="w-40 h-40 my-3 flex items-center justify-center">
                  <img
                    src={image || 'https://www.olivacafe.fun/assets/OlivaFrappe-x4VXaEOn.webp'}
                    alt={name || 'Preview'}
                    className="max-h-full max-w-full object-contain filter drop-shadow-[0_12px_20px_rgba(0,0,0,0.2)]"
                  />
                </div>

                {/* Details box */}
                <div className="w-full bg-[#EFEAE1] rounded-2xl p-3.5 border border-[#3B2219]/5 mt-1">
                  <h4 className="font-geo font-black text-sm text-[#3B2219] uppercase tracking-wide">
                    {name || 'Product Name'}
                  </h4>
                  <p className="font-script text-xs text-[#A77958] italic mt-0.5">
                    {italianName || 'Nome Italiano'}
                  </p>
                  <p className="text-[10px] text-[#3B2219]/70 line-clamp-1 mt-1">
                    {ingredients || 'Signature ingredients'}
                  </p>

                  <div className="flex items-center justify-between mt-3 pt-2 border-t border-[#3B2219]/10">
                    <div className="text-left">
                      <span className="font-geo text-sm font-black text-[#A77958]">
                        {formatPrice(price)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[10px] font-geo font-bold text-[#3B2219]/70">
                      <span>{protein}g Prot</span>
                      <span>•</span>
                      <span>{carbs}g Carbs</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Footer Actions */}
          <div className="pt-4 border-t border-[#3B2219]/10 flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl font-geo text-xs font-bold uppercase tracking-wider text-[#3B2219]/70 hover:bg-[#3B2219]/10 transition-colors cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saveSuccess}
              className="px-6 py-2.5 bg-[#3B2219] hover:bg-[#27140e] text-white rounded-xl font-geo font-black text-xs uppercase tracking-widest flex items-center gap-2 shadow-md hover:shadow-lg transition-all cursor-pointer hover:scale-105 active:scale-95 disabled:opacity-80"
            >
              {saveSuccess ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>Saved Instantly!</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 text-[#D4AF37]" />
                  <span>{productToEdit ? 'Update Product Instantly' : 'Publish Product to Live Menu'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};
