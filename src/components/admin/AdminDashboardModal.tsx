import React, { useState, useMemo, useEffect } from 'react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useProducts } from '../../context/ProductContext';
import { useCurrency } from '../../context/CurrencyContext';
import { CoffeeItem, MainCategory } from '../../types';
import { AdminLoginView } from './AdminLoginView';
import { AdminProductEditorModal } from './AdminProductEditorModal';
import { AdminLikesTab } from './AdminLikesTab';
import { AdminSupabaseTab } from './AdminSupabaseTab';
import { ConfirmModal } from './ConfirmModal';
import { OlivaLogo } from '../OlivaLogo';
import { useLikes } from '../../context/LikesContext';
import { 
  X, 
  Plus, 
  Search, 
  Filter, 
  Edit3, 
  Trash2, 
  Copy, 
  Flame, 
  RefreshCw, 
  Download, 
  Upload, 
  LogOut, 
  ShieldCheck, 
  Sparkles, 
  Check, 
  AlertCircle,
  TrendingUp,
  Layers,
  ArrowUpDown,
  ExternalLink,
  Key,
  Database,
  Cloud,
  HardDrive,
  Heart,
  BellRing,
  Smartphone,
  Send,
  MessageSquare
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { googleDriveService } from '../../services/googleDriveService';

interface AdminDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectProductForPreview?: (item: CoffeeItem) => void;
}

export const AdminDashboardModal: React.FC<AdminDashboardModalProps> = ({
  isOpen,
  onClose,
  onSelectProductForPreview,
}) => {
  const { isAuthenticated, adminEmail, logout, updateCredentials } = useAdminAuth();
  const { formatPrice } = useCurrency();
  const { 
    products, 
    heroBgImage,
    setHeroBgImage,
    deleteProduct, 
    duplicateProduct, 
    resetToDefault, 
    exportProductsJSON, 
    importProductsJSON,
    supabaseStatus,
    supabaseConfig
  } = useProducts();

  // State
  const [activeTab, setActiveTab] = useState<'products' | 'likes' | 'supabase' | 'database' | 'settings'>('products');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'name' | 'price-asc' | 'price-desc' | 'calories' | 'carbs'>('name');
  const [heroBgInput, setHeroBgInput] = useState<string>(heroBgImage || '');
  
  // Likes & Realtime Notifications Context
  const { 
    activityLog, 
    notificationPermission, 
    getLikes, 
    adminPhone, 
    setAdminPhone, 
    sendTestNotification, 
    sendWhatsAppAlert,
    requestNotificationPermission 
  } = useLikes();
  const [settingsPhone, setSettingsPhone] = useState(adminPhone);
  const [phoneSavedBanner, setPhoneSavedBanner] = useState(false);

  // Editor state
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [productToEdit, setProductToEdit] = useState<CoffeeItem | null>(null);

  // Notifications
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // In-app confirmation modal (immune to iframe window.confirm blocking)
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
    variant?: 'danger' | 'warning' | 'info';
    onConfirm: () => void | Promise<void>;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  // Database tools state
  const [jsonImportText, setJsonImportText] = useState('');
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [isDriveUploading, setIsDriveUploading] = useState(false);
  const [driveUploadResult, setDriveUploadResult] = useState<{ url?: string; name?: string; error?: string } | null>(null);
  const [customDriveClientId, setCustomDriveClientId] = useState<string>(() => {
    try {
      return localStorage.getItem('oliva_google_client_id') || '';
    } catch {
      return '';
    }
  });

  // Settings credentials
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [credMessage, setCredMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  // Instant real-time notification in Admin Dashboard when any customer likes a product
  useEffect(() => {
    const handleLikeEvent = (e: any) => {
      const detail = e?.detail;
      if (detail?.event?.type === 'like') {
        showToast(`❤️ Live: Customer just liked ${detail.event.productName}! Total: ${detail.event.newLikesCount} likes`);
      }
    };

    window.addEventListener('oliva_likes_changed', handleLikeEvent);
    return () => {
      window.removeEventListener('oliva_likes_changed', handleLikeEvent);
    };
  }, []);

  // Filter & Sort Products
  const filteredProducts = useMemo(() => {
    return products
      .filter((item) => {
        const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
        const q = searchQuery.toLowerCase().trim();
        const matchesSearch =
          !q ||
          item.name.toLowerCase().includes(q) ||
          item.italianName.toLowerCase().includes(q) ||
          item.subCategory.toLowerCase().includes(q) ||
          item.ingredients.toLowerCase().includes(q);

        return matchesCategory && matchesSearch;
      })
      .sort((a, b) => {
        if (sortBy === 'price-asc') return a.price - b.price;
        if (sortBy === 'price-desc') return b.price - a.price;
        if (sortBy === 'calories') return (b.calories || 0) - (a.calories || 0);
        if (sortBy === 'carbs') return (b.nutrition?.carbs || 0) - (a.nutrition?.carbs || 0);
        return a.name.localeCompare(b.name);
      });
  }, [products, selectedCategory, searchQuery, sortBy]);

  // Summary Metrics
  const metrics = useMemo(() => {
    const total = products.length;
    const avgPrice = (products.reduce((acc, p) => acc + p.price, 0) / (total || 1)).toFixed(2);
    const coldDrinksCount = products.filter((p) => p.category === 'Cold Drinks').length;
    const hotDrinksCount = products.filter((p) => p.category === 'Hot Drinks').length;
    const dessertsCount = products.filter((p) => p.category === 'Desserts').length;
    const sandwichesCount = products.filter((p) => p.category === 'Sandwiches').length;
    const yogurtCount = products.filter((p) => p.category === 'Yogurt').length;
    const shishaCount = products.filter((p) => p.category === 'Shisha').length;
    const totalLikesCount = products.reduce((acc, p) => acc + getLikes(p.id), 0);

    return {
      total,
      avgPrice,
      coldDrinksCount,
      hotDrinksCount,
      dessertsCount,
      sandwichesCount,
      yogurtCount,
      shishaCount,
      totalLikesCount,
    };
  }, [products, getLikes]);

  // Handlers
  const handleOpenAdd = () => {
    setProductToEdit(null);
    setIsEditorOpen(true);
  };

  const handleOpenEdit = (item: CoffeeItem) => {
    setProductToEdit(item);
    setIsEditorOpen(true);
  };

  const handleDelete = (id: string, name: string) => {
    setConfirmModal({
      isOpen: true,
      title: 'Delete Product',
      message: `Are you sure you want to delete "${name}"? It will be removed instantly from the catalog and any connected devices without page refresh.`,
      confirmLabel: 'Delete Product',
      cancelLabel: 'Keep Product',
      variant: 'danger',
      onConfirm: () => {
        deleteProduct(id);
        setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        showToast(`Removed "${name}" from live catalog.`);
      },
    });
  };

  const handleDuplicate = (id: string, name: string) => {
    const cloned = duplicateProduct(id);
    if (cloned) {
      showToast(`Created duplicate copy of "${name}".`);
      setProductToEdit(cloned);
      setIsEditorOpen(true);
    }
  };

  const handleResetCatalog = () => {
    setConfirmModal({
      isOpen: true,
      title: 'Reset Catalog to Baseline',
      message: 'Reset entire catalog to original Oliva baseline? Any custom products you created will be restored to factory default menu items.',
      confirmLabel: 'Reset Catalog',
      cancelLabel: 'Cancel',
      variant: 'warning',
      onConfirm: () => {
        resetToDefault();
        setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        showToast('Catalog restored to original Oliva baseline.');
      },
    });
  };

  const handleExport = () => {
    const jsonStr = exportProductsJSON();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `oliva-products-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Exported product database JSON successfully.');
  };

  const handleUploadToGoogleDrive = async (fileToUpload?: File) => {
    setIsDriveUploading(true);
    setDriveUploadResult(null);

    try {
      const clientId = customDriveClientId.trim();
      if (!clientId) {
        throw new Error('Please enter your Google OAuth Client ID first (or create one in Google Cloud Console with Drive API enabled).');
      }

      // Save client ID for convenient future use
      try {
        localStorage.setItem('oliva_google_client_id', clientId);
      } catch {
        // ignore
      }

      showToast('Connecting to Google Drive...');
      const token = await googleDriveService.getAccessToken(clientId);

      let fileName = `oliva-coffee-backup-${new Date().toISOString().slice(0, 10)}.json`;
      let fileContent: string | File = exportProductsJSON();
      let mimeType = 'application/json';

      if (fileToUpload) {
        fileName = fileToUpload.name;
        fileContent = fileToUpload;
        mimeType = fileToUpload.type || 'application/octet-stream';
      }

      showToast('Uploading file to Google Drive...');
      const result = await googleDriveService.uploadFile({
        fileName,
        fileContent,
        mimeType,
        folderName: 'Oliva Coffee Backups',
        accessToken: token,
      });

      if (result.success) {
        setDriveUploadResult({
          name: result.fileName,
          url: result.webViewLink,
        });
        showToast(`Uploaded "${result.fileName}" to Google Drive!`);
      } else {
        setDriveUploadResult({
          error: result.error || 'Upload failed',
        });
      }
    } catch (err: any) {
      setDriveUploadResult({
        error: err.message || 'Could not connect to Google Drive',
      });
    } finally {
      setIsDriveUploading(false);
    }
  };

  const handleImport = () => {
    if (!jsonImportText.trim()) return;
    const res = importProductsJSON(jsonImportText);
    setImportStatus(res.message);
    if (res.success) {
      showToast(res.message);
      setJsonImportText('');
    }
  };

  const handleSaveCredentials = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail && !newPassword) return;
    updateCredentials(newEmail, newPassword);
    setCredMessage('Admin credentials updated successfully.');
    setTimeout(() => setCredMessage(null), 3000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-[#3B2219]/60 backdrop-blur-sm cursor-pointer"
      />

      {/* Floating Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.9 }}
            className="fixed top-6 left-1/2 -translate-x-1/2 z-60 bg-[#3B2219] text-white px-5 py-3 rounded-2xl shadow-2xl border border-white/20 font-geo text-xs font-bold uppercase tracking-wider flex items-center gap-2.5"
          >
            <Check className="w-4 h-4 text-emerald-400" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Container */}
      <motion.div
        initial={{ scale: 0.96, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.96, opacity: 0, y: 20 }}
        className="relative z-10 w-full max-w-6xl bg-[#FAF7F2] rounded-3xl shadow-2xl border border-[#3B2219]/15 overflow-hidden flex flex-col max-h-[92vh]"
      >
        {/* If NOT Authenticated: Show Login View */}
        {!isAuthenticated ? (
          <div className="p-6 sm:p-12 flex items-center justify-center">
            <AdminLoginView onClose={onClose} />
          </div>
        ) : (
          /* Authenticated Admin Dashboard Workspace */
          <div className="flex flex-col h-full overflow-hidden">
            {/* Top Bar Header */}
            <div className="p-4 sm:p-6 border-b border-[#3B2219]/10 bg-white/80 backdrop-blur-md flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#FAF7F2] border border-[#3B2219]/15 flex items-center justify-center shadow-xs p-1">
                  <OlivaLogo size="sm" alt="Oliva" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-geo text-lg sm:text-xl font-black text-[#3B2219] uppercase tracking-tight">
                      Oliva Admin Dashboard
                    </h3>
                    <span className="bg-[#3D4A2B] text-white text-[9px] font-geo font-black px-2 py-0.5 rounded-full uppercase tracking-widest">
                      LIVE SYNC
                    </span>
                  </div>
                  <p className="font-geo text-xs text-[#3B2219]/60">
                    Logged in as <span className="font-bold text-[#3B2219]">{adminEmail}</span> • Instant reactive updates
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 sm:gap-3">
                {/* Supabase Quick Connection Indicator */}
                <button
                  type="button"
                  onClick={() => setActiveTab('supabase')}
                  className={`hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-geo font-bold transition-all cursor-pointer shadow-2xs ${
                    supabaseStatus === 'connected'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                      : 'bg-[#FAF7F2] text-[#3B2219]/70 border-[#3B2219]/15 hover:bg-[#EFEAE1]'
                  }`}
                  title="Supabase Database Link & Settings"
                >
                  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current text-[#3ECF8E]" xmlns="http://www.w3.org/2000/svg">
                    <path d="M21.362 9.354H12V.396a.396.396 0 0 0-.716-.233L.32 14.24a.396.396 0 0 0 .316.638H12v8.726a.396.396 0 0 0 .716.233l10.964-14.077a.396.396 0 0 0-.316-.638z" />
                  </svg>
                  <span>Supabase: {supabaseStatus === 'connected' ? 'Live' : 'Connect'}</span>
                  {supabaseStatus === 'connected' && (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleOpenAdd}
                  className="px-4 py-2 bg-[#3B2219] hover:bg-[#27140e] text-white rounded-xl font-geo text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-xs hover:scale-105 active:scale-95 transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-[#D4AF37]" />
                  <span>Add Product</span>
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-2 bg-[#FAF7F2] hover:bg-[#EFEAE1] text-[#3B2219] border border-[#3B2219]/15 rounded-xl font-geo text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="View Live Web Storefront"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Storefront</span>
                </button>

                <button
                  type="button"
                  onClick={logout}
                  className="p-2 text-red-600 hover:bg-red-50 rounded-xl transition-colors cursor-pointer"
                  title="Log Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="p-2 text-[#3B2219]/50 hover:text-[#3B2219] hover:bg-[#3B2219]/10 rounded-full transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Quick Metrics Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2 p-4 bg-[#EFEAE1]/50 border-b border-[#3B2219]/10">
              <div className="bg-white p-2.5 rounded-xl border border-[#3B2219]/10 text-center">
                <span className="font-geo text-[10px] text-[#3B2219]/60 uppercase font-bold block">Total Items</span>
                <span className="font-geo text-lg font-black text-[#3B2219]">{metrics.total}</span>
              </div>
              <div className="bg-white p-2.5 rounded-xl border border-[#3B2219]/10 text-center">
                <span className="font-geo text-[10px] text-[#3B2219]/60 uppercase font-bold block">Cold Drinks</span>
                <span className="font-geo text-lg font-black text-[#3D4A2B]">{metrics.coldDrinksCount}</span>
              </div>
              <div className="bg-white p-2.5 rounded-xl border border-[#3B2219]/10 text-center">
                <span className="font-geo text-[10px] text-[#3B2219]/60 uppercase font-bold block">Hot Drinks</span>
                <span className="font-geo text-lg font-black text-[#A77958]">{metrics.hotDrinksCount}</span>
              </div>
              <div className="bg-white p-2.5 rounded-xl border border-[#3B2219]/10 text-center">
                <span className="font-geo text-[10px] text-[#3B2219]/60 uppercase font-bold block">Desserts</span>
                <span className="font-geo text-lg font-black text-[#3B2219]">{metrics.dessertsCount}</span>
              </div>
              <div className="bg-white p-2.5 rounded-xl border border-[#3B2219]/10 text-center">
                <span className="font-geo text-[10px] text-[#3B2219]/60 uppercase font-bold block">Panini & Bowls</span>
                <span className="font-geo text-lg font-black text-[#3D4A2B]">{metrics.sandwichesCount + metrics.yogurtCount}</span>
              </div>
              <div className="bg-white p-2.5 rounded-xl border border-[#3B2219]/10 text-center">
                <span className="font-geo text-[10px] text-[#3B2219]/60 uppercase font-bold block">Avg Price</span>
                <span className="font-geo text-sm sm:text-base font-black text-[#A77958] whitespace-nowrap">{formatPrice(Number(metrics.avgPrice))}</span>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('likes')}
                className="bg-white hover:bg-rose-50/60 p-2.5 rounded-xl border border-rose-200 text-center transition-colors cursor-pointer shadow-2xs group"
                title="View Real-Time Likes & Notification Manager"
              >
                <span className="font-geo text-[10px] text-rose-600 uppercase font-bold flex items-center justify-center gap-1 group-hover:scale-105 transition-transform">
                  <Heart className="w-3 h-3 fill-rose-500 text-rose-500" />
                  <span>Live Likes</span>
                </span>
                <span className="font-geo text-lg font-black text-rose-700">{metrics.totalLikesCount}</span>
              </button>
            </div>

            {/* Navigation Tabs */}
            <div className="flex border-b border-[#3B2219]/10 px-6 bg-[#FAF7F2] gap-4 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setActiveTab('products')}
                className={`py-3 font-geo text-xs font-bold uppercase tracking-wider flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === 'products'
                    ? 'border-[#3B2219] text-[#3B2219]'
                    : 'border-transparent text-[#3B2219]/50 hover:text-[#3B2219]'
                }`}
              >
                <Layers className="w-4 h-4" />
                <span>Products Catalog ({products.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('likes')}
                className={`py-3 font-geo text-xs font-bold uppercase tracking-wider flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === 'likes'
                    ? 'border-rose-600 text-rose-700'
                    : 'border-transparent text-[#3B2219]/50 hover:text-[#3B2219]'
                }`}
              >
                <Heart className={`w-4 h-4 ${activeTab === 'likes' ? 'fill-rose-500 text-rose-500' : 'text-rose-500'}`} />
                <span>Live Likes & Alerts</span>
                {activityLog.length > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] font-geo font-black bg-rose-100 text-rose-800">
                    {activityLog.length}
                  </span>
                )}
                {notificationPermission === 'granted' && (
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" title="Browser notifications active" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('supabase')}
                className={`py-3 font-geo text-xs font-bold uppercase tracking-wider flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === 'supabase'
                    ? 'border-[#3ECF8E] text-[#178553]'
                    : 'border-transparent text-[#3B2219]/50 hover:text-[#3B2219]'
                }`}
              >
                <div className="w-4 h-4 flex items-center justify-center">
                  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current text-[#3ECF8E]" xmlns="http://www.w3.org/2000/svg">
                    <path d="M21.362 9.354H12V.396a.396.396 0 0 0-.716-.233L.32 14.24a.396.396 0 0 0 .316.638H12v8.726a.396.396 0 0 0 .716.233l10.964-14.077a.396.396 0 0 0-.316-.638z" />
                  </svg>
                </div>
                <span>Supabase Cloud DB</span>
                {supabaseStatus === 'connected' ? (
                  <span className="flex items-center gap-1 text-[10px] font-black px-1.5 py-0.5 rounded-full bg-[#3ECF8E]/20 text-[#178553]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#3ECF8E] animate-pulse" />
                    <span>LIVE</span>
                  </span>
                ) : (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[#3B2219]/10 text-[#3B2219]/60">
                    SETUP
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('database')}
                className={`py-3 font-geo text-xs font-bold uppercase tracking-wider flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === 'database'
                    ? 'border-[#3B2219] text-[#3B2219]'
                    : 'border-transparent text-[#3B2219]/50 hover:text-[#3B2219]'
                }`}
              >
                <Database className="w-4 h-4" />
                <span>Backup & Import/Export</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                className={`py-3 font-geo text-xs font-bold uppercase tracking-wider flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === 'settings'
                    ? 'border-[#3B2219] text-[#3B2219]'
                    : 'border-transparent text-[#3B2219]/50 hover:text-[#3B2219]'
                }`}
              >
                <Key className="w-4 h-4" />
                <span>Admin Settings</span>
              </button>
            </div>

            {/* TAB CONTENT */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              {/* TAB 1: PRODUCTS CATALOG & EDITORS */}
              {activeTab === 'products' && (
                <div className="space-y-4">
                  {/* Search, Filter & Sort Controls */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-[#3B2219]/10 shadow-2xs">
                    {/* Search Input */}
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#3B2219]/40" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search by name, ingredients, or subcategory..."
                        className="w-full pl-9 pr-3 py-2 bg-[#FAF7F2] rounded-xl border border-[#3B2219]/15 font-geo text-xs focus:ring-2 focus:ring-[#3B2219] focus:outline-hidden"
                      />
                    </div>

                    {/* Category Filter */}
                    <div className="flex items-center gap-2">
                      <select
                        value={selectedCategory}
                        onChange={(e) => setSelectedCategory(e.target.value)}
                        className="px-3 py-2 bg-[#FAF7F2] rounded-xl border border-[#3B2219]/15 font-geo text-xs font-bold text-[#3B2219] focus:ring-2 focus:ring-[#3B2219] focus:outline-hidden cursor-pointer"
                      >
                        <option value="all">All Categories ({products.length})</option>
                        <option value="Cold Drinks">Cold Drinks</option>
                        <option value="Hot Drinks">Hot Drinks</option>
                        <option value="Desserts">Desserts</option>
                        <option value="Sandwiches">Sandwiches</option>
                        <option value="Yogurt">Greek Yogurt</option>
                        <option value="Shisha">Shisha Lounge</option>
                      </select>

                      {/* Sort Dropdown */}
                      <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as any)}
                        className="px-3 py-2 bg-[#FAF7F2] rounded-xl border border-[#3B2219]/15 font-geo text-xs font-bold text-[#3B2219] focus:ring-2 focus:ring-[#3B2219] focus:outline-hidden cursor-pointer"
                      >
                        <option value="name">Name (A-Z)</option>
                        <option value="price-asc">Price (Low → High)</option>
                        <option value="price-desc">Price (High → Low)</option>
                        <option value="calories">Calories (High → Low)</option>
                        <option value="carbs">Carbs (High → Low)</option>
                      </select>
                    </div>
                  </div>

                  {/* Products Table */}
                  <div className="bg-white rounded-2xl border border-[#3B2219]/10 overflow-hidden shadow-2xs">
                    {filteredProducts.length === 0 ? (
                      <div className="text-center py-12 text-[#3B2219]/60">
                        <AlertCircle className="w-10 h-10 mx-auto mb-2 text-[#A77958]" />
                        <p className="font-geo font-bold text-sm">No products found matching your search</p>
                        <button
                          type="button"
                          onClick={() => {
                            setSearchQuery('');
                            setSelectedCategory('all');
                          }}
                          className="mt-2 text-xs font-geo font-bold underline text-[#3B2219] cursor-pointer"
                        >
                          Reset Filters
                        </button>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-[#FAF7F2] border-b border-[#3B2219]/10 font-geo text-[10px] font-black uppercase text-[#3B2219]/70 tracking-wider">
                              <th className="p-3.5">Product</th>
                              <th className="p-3.5">Category</th>
                              <th className="p-3.5">Price</th>
                              <th className="p-3.5">Calories & Carbs</th>
                              <th className="p-3.5">Protein / Fat</th>
                              <th className="p-3.5 text-right">Live Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#3B2219]/5 text-xs font-geo">
                            {filteredProducts.map((item) => (
                              <tr key={item.id} className="hover:bg-[#FAF7F2]/60 transition-colors">
                                {/* Product Info + Photo */}
                                <td className="p-3.5">
                                  <div className="flex items-center gap-3">
                                    <div className="w-12 h-12 rounded-xl bg-[#FAF7F2] border border-[#3B2219]/10 flex items-center justify-center overflow-hidden shrink-0">
                                      <img
                                        src={item.image || 'https://www.olivacafe.fun/assets/OlivaFrappe-x4VXaEOn.webp'}
                                        alt={item.name}
                                        className="max-h-full max-w-full object-contain filter drop-shadow-xs"
                                      />
                                    </div>
                                    <div>
                                      <div className="font-black text-sm text-[#3B2219] flex items-center gap-1.5">
                                        <span>{item.name}</span>
                                        {item.popular && (
                                          <span className="bg-amber-100 text-amber-800 text-[9px] px-1.5 py-0.2 rounded-full font-bold">
                                            Popular
                                          </span>
                                        )}
                                        {item.isNew && (
                                          <span className="bg-emerald-100 text-emerald-800 text-[9px] px-1.5 py-0.2 rounded-full font-bold">
                                            New
                                          </span>
                                        )}
                                      </div>
                                      <span className="font-script text-xs text-[#A77958] italic block">
                                        {item.italianName}
                                      </span>
                                      <span className="text-[10px] text-[#3B2219]/60 line-clamp-1 mt-0.5">
                                        {item.ingredients}
                                      </span>
                                    </div>
                                  </div>
                                </td>

                                {/* Category */}
                                <td className="p-3.5">
                                  <span className="px-2.5 py-1 rounded-full bg-[#3B2219]/5 border border-[#3B2219]/10 font-bold text-[11px] text-[#3B2219] whitespace-nowrap">
                                    {item.category}
                                  </span>
                                  <span className="text-[10px] text-[#3B2219]/50 block mt-1">
                                    {item.subCategory}
                                  </span>
                                </td>

                                {/* Price */}
                                <td className="p-3.5">
                                  <span className="font-black text-sm text-[#A77958] whitespace-nowrap">
                                    {formatPrice(item.price)}
                                  </span>
                                  {item.originalPrice && (
                                    <span className="text-[10px] text-[#3B2219]/40 line-through block whitespace-nowrap">
                                      {formatPrice(item.originalPrice)}
                                    </span>
                                  )}
                                </td>

                                {/* Calories & Carbs */}
                                <td className="p-3.5">
                                  <div className="flex items-center gap-1 font-bold text-[#3B2219]">
                                    <Flame className="w-3.5 h-3.5 text-[#3D4A2B]" />
                                    <span>{item.calories ?? item.nutrition?.calories ?? 0} Kcal</span>
                                  </div>
                                  <span className="text-[10px] text-[#3B2219]/60 font-bold block mt-0.5">
                                    Carbs: {item.nutrition?.carbs ?? 0}g
                                  </span>
                                </td>

                                {/* Protein & Fat */}
                                <td className="p-3.5">
                                  <span className="text-[11px] font-bold text-[#3D4A2B] block">
                                    Prot: {item.nutrition?.protein ?? 0}g
                                  </span>
                                  <span className="text-[10px] text-[#3B2219]/60 block mt-0.5">
                                    Fat: {item.nutrition?.fat ?? 0}g
                                  </span>
                                </td>

                                {/* Actions */}
                                <td className="p-3.5 text-right whitespace-nowrap">
                                  <div className="flex items-center justify-end gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => handleOpenEdit(item)}
                                      className="p-1.5 bg-[#3B2219] text-white rounded-lg hover:bg-[#27140e] transition-colors cursor-pointer shadow-2xs"
                                      title="Edit Product Details"
                                    >
                                      <Edit3 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDuplicate(item.id, item.name)}
                                      className="p-1.5 bg-[#FAF7F2] text-[#3B2219] border border-[#3B2219]/20 rounded-lg hover:bg-[#EFEAE1] transition-colors cursor-pointer"
                                      title="Duplicate Product"
                                    >
                                      <Copy className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDelete(item.id, item.name)}
                                      className="p-1.5 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors cursor-pointer"
                                      title="Delete Product"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 2: LIVE LIKES & REAL-TIME NOTIFICATIONS */}
              {activeTab === 'likes' && (
                <AdminLikesTab
                  products={products}
                  formatPrice={formatPrice}
                  onSelectProductForPreview={onSelectProductForPreview}
                  showToast={showToast}
                />
              )}

              {/* TAB 3: SUPABASE CLOUD DATABASE & REALTIME */}
              {activeTab === 'supabase' && (
                <AdminSupabaseTab showToast={showToast} />
              )}

              {/* TAB 4: BACKUP & DATABASE TOOLS */}
              {activeTab === 'database' && (
                <div className="space-y-6 max-w-2xl mx-auto">
                  {/* Export / Reset Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="bg-white p-5 rounded-2xl border border-[#3B2219]/10 shadow-2xs space-y-3">
                      <div className="flex items-center gap-2 text-[#3B2219]">
                        <Download className="w-5 h-5 text-[#3D4A2B]" />
                        <h4 className="font-geo font-black text-sm uppercase">Export Menu JSON</h4>
                      </div>
                      <p className="text-xs text-[#3B2219]/70">
                        Download the current live database file containing all your customized products, prices, macros, and images.
                      </p>
                      <button
                        type="button"
                        onClick={handleExport}
                        className="w-full py-2.5 bg-[#3D4A2B] hover:bg-[#2d381f] text-white rounded-xl font-geo text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Download className="w-4 h-4" />
                        <span>Export JSON File</span>
                      </button>
                    </div>

                    <div className="bg-white p-5 rounded-2xl border border-[#3B2219]/10 shadow-2xs space-y-3">
                      <div className="flex items-center gap-2 text-[#3B2219]">
                        <RefreshCw className="w-5 h-5 text-amber-600" />
                        <h4 className="font-geo font-black text-sm uppercase">Reset to Default</h4>
                      </div>
                      <p className="text-xs text-[#3B2219]/70">
                        Restore all original extracted Oliva menu products and revert any unsaved custom changes.
                      </p>
                      <button
                        type="button"
                        onClick={handleResetCatalog}
                        className="w-full py-2.5 bg-white border border-[#3B2219]/20 hover:bg-red-50 text-red-700 rounded-xl font-geo text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <RefreshCw className="w-4 h-4" />
                        <span>Reset to Factory Oliva</span>
                      </button>
                    </div>
                  </div>

                  {/* Google Drive Direct Cloud Backup Section */}
                  <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#3B2219]/10 shadow-2xs space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 border border-blue-100">
                          <HardDrive className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="font-geo font-black text-sm sm:text-base uppercase text-[#3B2219]">
                            Upload to Google Drive
                          </h4>
                          <p className="text-[11px] text-[#3B2219]/60">
                            Back up your menu products or upload any file directly to your Google Drive.
                          </p>
                        </div>
                      </div>
                      <span className="hidden sm:inline-block px-2.5 py-1 bg-blue-50 text-blue-700 text-[10px] font-geo font-black uppercase rounded-full border border-blue-200">
                        Google Workspace
                      </span>
                    </div>

                    <div className="space-y-3 bg-[#FAF7F2] p-4 rounded-xl border border-[#3B2219]/10">
                      <div>
                        <label className="block font-geo font-bold text-xs uppercase text-[#3B2219] mb-1">
                          Google OAuth Client ID (Web Application)
                        </label>
                        <input
                          type="text"
                          value={customDriveClientId}
                          onChange={(e) => setCustomDriveClientId(e.target.value)}
                          placeholder="e.g. 426952040125-...apps.googleusercontent.com"
                          className="w-full px-3.5 py-2 bg-white rounded-xl border border-[#3B2219]/15 font-mono text-xs focus:ring-2 focus:ring-[#3B2219] focus:outline-hidden"
                        />
                        <p className="text-[10px] text-[#3B2219]/60 mt-1">
                          Stored locally in your browser. Allows direct browser-to-Drive file uploads.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 pt-1">
                        <button
                          type="button"
                          disabled={isDriveUploading}
                          onClick={() => handleUploadToGoogleDrive()}
                          className="py-2.5 px-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl font-geo text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-colors cursor-pointer shadow-xs"
                        >
                          <Cloud className="w-4 h-4" />
                          <span>{isDriveUploading ? 'Uploading to Drive...' : 'Upload Menu Catalog to Drive'}</span>
                        </button>

                        <label className="py-2.5 px-4 bg-white border border-[#3B2219]/20 hover:bg-[#FAF7F2] text-[#3B2219] rounded-xl font-geo text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-colors cursor-pointer">
                          <Upload className="w-4 h-4 text-[#A77958]" />
                          <span>Upload Any File to Drive</span>
                          <input
                            type="file"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                handleUploadToGoogleDrive(file);
                                e.target.value = '';
                              }
                            }}
                          />
                        </label>
                      </div>

                      {/* Drive Upload Result */}
                      {driveUploadResult && (
                        <div className={`p-3 rounded-xl text-xs font-geo ${
                          driveUploadResult.error 
                            ? 'bg-red-50 text-red-700 border border-red-200' 
                            : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        }`}>
                          {driveUploadResult.error ? (
                            <div className="flex items-center gap-2">
                              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                              <span>{driveUploadResult.error}</span>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                                <span>Uploaded <strong>{driveUploadResult.name}</strong> to Google Drive!</span>
                              </div>
                              {driveUploadResult.url && (
                                <a
                                  href={driveUploadResult.url}
                                  target="_blank"
                                  rel="noreferrer noopener"
                                  className="underline font-bold text-emerald-700 hover:text-emerald-900 inline-flex items-center gap-1"
                                >
                                  <span>Open in Drive</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Import JSON Section */}
                  <div className="bg-white p-5 rounded-2xl border border-[#3B2219]/10 shadow-2xs space-y-3">
                    <div className="flex items-center gap-2 text-[#3B2219]">
                      <Upload className="w-5 h-5 text-[#3B2219]" />
                      <h4 className="font-geo font-black text-sm uppercase">Import Products JSON</h4>
                    </div>
                    <p className="text-xs text-[#3B2219]/70">
                      Paste a valid JSON array of products to instantly load into the live store.
                    </p>
                    <textarea
                      rows={5}
                      value={jsonImportText}
                      onChange={(e) => setJsonImportText(e.target.value)}
                      placeholder='[ { "id": "custom-drink", "name": "Custom Drink", "price": 6.50, ... } ]'
                      className="w-full p-3 bg-[#FAF7F2] rounded-xl border border-[#3B2219]/15 font-mono text-xs focus:ring-2 focus:ring-[#3B2219] focus:outline-hidden"
                    />
                    {importStatus && (
                      <p className="text-xs font-geo font-bold text-[#3B2219]">{importStatus}</p>
                    )}
                    <button
                      type="button"
                      onClick={handleImport}
                      className="py-2.5 px-5 bg-[#3B2219] hover:bg-[#27140e] text-white rounded-xl font-geo text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Upload className="w-4 h-4" />
                      <span>Import Products into Live Store</span>
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 3: ADMIN SETTINGS & CREDENTIALS */}
              {activeTab === 'settings' && (
                <div className="max-w-xl mx-auto space-y-6">
                  {/* Hero Background Image Settings Card */}
                  <div className="bg-white p-6 rounded-2xl border border-[#3B2219]/10 shadow-2xs space-y-4">
                    <div className="flex items-center gap-2.5">
                      <Sparkles className="w-5 h-5 text-[#A77958]" />
                      <h4 className="font-geo font-black text-base uppercase text-[#3B2219]">
                        Hero Section Background
                      </h4>
                    </div>
                    <p className="text-xs text-[#3B2219]/70">
                      Customize the full-bleed background image displayed behind the main Oliva hero section.
                    </p>

                    {/* Active Hero Image Preview */}
                    <div className="relative w-full h-36 rounded-xl overflow-hidden border border-[#3B2219]/15 bg-[#FAF7F2]">
                      <img
                        src={heroBgInput || heroBgImage || '/hero-image.webp'}
                        alt="Hero Preview"
                        className="w-full h-full object-cover object-center"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = '/hero-image.webp';
                        }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex items-end p-2.5">
                        <span className="text-[11px] font-geo font-bold text-white tracking-wide">
                          Active Hero Drink Scene: {heroBgImage ? 'Custom' : 'Court-Side Caramel Frappe (Compressed HD)'}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {/* Quick Presets */}
                      <div>
                        <label className="block font-geo font-bold text-xs uppercase text-[#3B2219] mb-1.5">
                          Quick Presets
                        </label>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setHeroBgInput('/hero-image.webp');
                              setHeroBgImage('/hero-image.webp');
                              showToast('Set to Court-Side Caramel Drink (hero-image.webp)');
                            }}
                            className="px-3 py-1.5 bg-[#FAF7F2] hover:bg-[#3B2219]/10 border border-[#3B2219]/20 rounded-lg text-xs font-geo font-bold text-[#3B2219] transition-colors cursor-pointer"
                          >
                            Court-Side Caramel Drink (Compressed WebP)
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setHeroBgInput('/hero-image.jpg');
                              setHeroBgImage('/hero-image.jpg');
                              showToast('Set to Court-Side Caramel Drink (hero-image.jpg)');
                            }}
                            className="px-3 py-1.5 bg-[#FAF7F2] hover:bg-[#3B2219]/10 border border-[#3B2219]/20 rounded-lg text-xs font-geo font-bold text-[#3B2219] transition-colors cursor-pointer"
                          >
                            Court-Side Caramel Drink (JPG)
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block font-geo font-bold text-xs uppercase text-[#3B2219] mb-1">
                          Image URL or Path
                        </label>
                        <input
                          type="text"
                          value={heroBgInput}
                          onChange={(e) => setHeroBgInput(e.target.value)}
                          placeholder="/hero-image.webp"
                          className="w-full px-3.5 py-2 bg-[#FAF7F2] rounded-xl border border-[#3B2219]/15 font-geo text-xs focus:ring-2 focus:ring-[#3B2219] focus:outline-hidden"
                        />
                      </div>

                      {/* File upload shortcut */}
                      <div>
                        <label className="block font-geo font-bold text-xs uppercase text-[#3B2219] mb-1">
                          Or Upload Image File
                        </label>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const reader = new FileReader();
                              reader.onload = (event) => {
                                const base64 = event.target?.result as string;
                                if (base64) {
                                  setHeroBgInput(base64);
                                  setHeroBgImage(base64);
                                  showToast('Hero background image updated!');
                                }
                              };
                              reader.readAsDataURL(file);
                            }
                          }}
                          className="w-full text-xs text-[#3B2219] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-geo file:font-bold file:bg-[#3B2219]/10 file:text-[#3B2219] hover:file:bg-[#3B2219]/20 cursor-pointer"
                        />
                      </div>

                      <div className="flex gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => {
                            setHeroBgImage(heroBgInput);
                            showToast('Hero background updated!');
                          }}
                          className="flex-1 py-2.5 bg-[#3D4A2B] hover:bg-[#2d381f] text-white rounded-xl font-geo text-xs font-black uppercase tracking-wider transition-colors cursor-pointer"
                        >
                          Save Background
                        </button>
                        {heroBgImage && (
                          <button
                            type="button"
                            onClick={() => {
                              setHeroBgInput('');
                              setHeroBgImage('');
                              showToast('Reset to standard court-side scene');
                            }}
                            className="px-4 py-2.5 bg-white border border-[#3B2219]/20 hover:bg-[#FAF7F2] text-[#3B2219] rounded-xl font-geo text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
                          >
                            Reset
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Admin Credentials Card */}
                  <div className="bg-white p-6 rounded-2xl border border-[#3B2219]/10 shadow-2xs space-y-4">
                    <div className="flex items-center gap-2.5">
                      <Key className="w-5 h-5 text-[#D4AF37]" />
                      <h4 className="font-geo font-black text-base uppercase text-[#3B2219]">
                        Update Admin Credentials
                      </h4>
                    </div>
                    <p className="text-xs text-[#3B2219]/70">
                      Change your dashboard login email and password for future sessions.
                    </p>

                    {credMessage && (
                      <div className="p-3 bg-emerald-50 text-emerald-800 rounded-xl text-xs font-geo font-bold flex items-center gap-2">
                        <Check className="w-4 h-4 text-emerald-600" />
                        <span>{credMessage}</span>
                      </div>
                    )}

                    <form onSubmit={handleSaveCredentials} className="space-y-3">
                      <div>
                        <label className="block font-geo font-bold text-xs uppercase text-[#3B2219] mb-1">
                          New Admin Email
                        </label>
                        <input
                          type="text"
                          value={newEmail}
                          onChange={(e) => setNewEmail(e.target.value)}
                          placeholder="admin@oliva.cafe"
                          className="w-full px-3.5 py-2 bg-[#FAF7F2] rounded-xl border border-[#3B2219]/15 font-geo text-xs focus:ring-2 focus:ring-[#3B2219] focus:outline-hidden"
                        />
                      </div>

                      <div>
                        <label className="block font-geo font-bold text-xs uppercase text-[#3B2219] mb-1">
                          New Password
                        </label>
                        <input
                          type="password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full px-3.5 py-2 bg-[#FAF7F2] rounded-xl border border-[#3B2219]/15 font-geo text-xs focus:ring-2 focus:ring-[#3B2219] focus:outline-hidden"
                        />
                      </div>

                      <button
                        type="submit"
                        className="w-full py-2.5 bg-[#3B2219] hover:bg-[#27140e] text-white rounded-xl font-geo text-xs font-black uppercase tracking-wider transition-colors cursor-pointer"
                      >
                        Save New Credentials
                      </button>
                    </form>
                  </div>

                  {/* Admin Mobile Phone & Notification Settings Card */}
                  <div className="bg-white p-6 rounded-2xl border border-[#3B2219]/10 shadow-2xs space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <Smartphone className="w-5 h-5 text-emerald-600" />
                        <h4 className="font-geo font-black text-base uppercase text-[#3B2219]">
                          Admin Phone & Push Notifications
                        </h4>
                      </div>
                      <span className="text-[10px] font-geo font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                        {notificationPermission === 'granted' ? 'ALERTS ON' : 'SETUP READY'}
                      </span>
                    </div>

                    <p className="text-xs text-[#3B2219]/70">
                      Configure your phone number to receive real-time notifications on your mobile device (tactile vibration, audio chime, and push banner).
                    </p>

                    {phoneSavedBanner && (
                      <div className="p-3 bg-emerald-50 text-emerald-800 rounded-xl text-xs font-geo font-bold flex items-center gap-2">
                        <Check className="w-4 h-4 text-emerald-600" />
                        <span>Phone number saved successfully!</span>
                      </div>
                    )}

                    <div className="space-y-3">
                      <div>
                        <label className="block font-geo font-bold text-xs uppercase text-[#3B2219] mb-1">
                          Admin Mobile Phone (with Country Code)
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="tel"
                            value={settingsPhone}
                            onChange={(e) => {
                              setSettingsPhone(e.target.value);
                              setPhoneSavedBanner(false);
                            }}
                            placeholder="+961 70 000000"
                            className="flex-1 px-3.5 py-2 bg-[#FAF7F2] rounded-xl border border-[#3B2219]/15 font-geo text-xs focus:ring-2 focus:ring-[#3B2219] focus:outline-hidden"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setAdminPhone(settingsPhone);
                              setPhoneSavedBanner(true);
                              showToast(`Saved phone: ${settingsPhone}`);
                              setTimeout(() => setPhoneSavedBanner(false), 2500);
                            }}
                            className="px-4 py-2 bg-[#3B2219] hover:bg-[#27140e] text-white rounded-xl font-geo text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
                          >
                            Save Phone
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2 pt-1">
                        {notificationPermission !== 'granted' && (
                          <button
                            type="button"
                            onClick={async () => {
                              const p = await requestNotificationPermission();
                              if (p === 'granted') {
                                showToast('Notifications enabled on your device!');
                                sendTestNotification();
                              }
                            }}
                            className="flex-1 py-2.5 bg-[#3D4A2B] hover:bg-[#2d381f] text-white rounded-xl font-geo text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <BellRing className="w-3.5 h-3.5 text-[#D4AF37]" />
                            <span>Enable Device Notifications</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            sendTestNotification();
                            showToast('🔔 Test notification & phone vibration fired!');
                          }}
                          className="flex-1 py-2.5 bg-[#FAF7F2] hover:bg-[#EFEAE1] text-[#3B2219] border border-[#3B2219]/20 rounded-xl font-geo text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Smartphone className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Test Phone Notification</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (!settingsPhone) {
                              showToast('Please enter your phone number first.');
                              return;
                            }
                            setAdminPhone(settingsPhone);
                            sendWhatsAppAlert(
                              '🔔 Oliva Coffee Alert: Test mobile notification received on your phone! Real-time alerts are operational.',
                              settingsPhone
                            );
                            showToast('Opening WhatsApp test alert...');
                          }}
                          className="py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-geo text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>WhatsApp Alert</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </motion.div>

      {/* Embedded Product Editor Modal */}
      <AdminProductEditorModal
        isOpen={isEditorOpen}
        onClose={() => setIsEditorOpen(false)}
        productToEdit={productToEdit}
        onSaved={(saved) => {
          showToast(`Saved "${saved.name}" live to menu!`);
        }}
      />

      {/* In-App Confirmation Modal (works reliably in iframes and mobile) */}
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmLabel={confirmModal.confirmLabel}
        cancelLabel={confirmModal.cancelLabel}
        variant={confirmModal.variant}
        onConfirm={confirmModal.onConfirm}
        onCancel={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
};
