import React, { useState, useMemo } from 'react';
import { CoffeeItem } from '../../types';
import { useLikes, LikeActivityEvent } from '../../context/LikesContext';
import { 
  Heart, 
  Bell, 
  BellRing, 
  BellOff, 
  Volume2, 
  VolumeX, 
  Check, 
  AlertCircle, 
  TrendingUp, 
  Search, 
  RotateCcw, 
  Trash2, 
  Plus, 
  Minus, 
  Sparkles, 
  ExternalLink,
  Flame,
  ShieldCheck,
  Radio,
  Smartphone,
  Send,
  MessageSquare,
  Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ConfirmModal } from './ConfirmModal';

interface AdminLikesTabProps {
  products: CoffeeItem[];
  formatPrice: (price: number) => string;
  onSelectProductForPreview?: (item: CoffeeItem) => void;
  showToast: (msg: string) => void;
}

export const AdminLikesTab: React.FC<AdminLikesTabProps> = ({
  products,
  formatPrice,
  onSelectProductForPreview,
  showToast,
}) => {
  const {
    likesMap,
    activityLog,
    notificationPermission,
    isSoundEnabled,
    adminPhone,
    setAdminPhone,
    sendWhatsAppAlert,
    getLikes,
    setProductLikes,
    resetToOfficialBaseline,
    resetAllLikesToZero,
    requestNotificationPermission,
    sendTestNotification,
    toggleSound,
    clearActivityLog,
    getTopSellProducts,
  } = useLikes();

  const [phoneInput, setPhoneInput] = useState(adminPhone);
  const [phoneSaved, setPhoneSaved] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [activeSubView, setActiveSubView] = useState<'feed' | 'catalog'>('feed');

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

  // Top sell ranked items
  const topSellEntries = useMemo(() => {
    return getTopSellProducts(products, 4);
  }, [getTopSellProducts, products]);

  // Total likes across all products
  const totalLikesAll = useMemo(() => {
    return products.reduce((acc, p) => acc + getLikes(p.id), 0);
  }, [products, getLikes]);

  // Filtered products for catalog likes manager
  const filteredProducts = useMemo(() => {
    return products
      .filter((item) => {
        const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
        const q = searchQuery.toLowerCase().trim();
        const matchesSearch =
          !q ||
          item.name.toLowerCase().includes(q) ||
          item.italianName.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q);

        return matchesCategory && matchesSearch;
      })
      .sort((a, b) => {
        const likesA = getLikes(a.id);
        const likesB = getLikes(b.id);
        if (likesB !== likesA) return likesB - likesA;
        return a.name.localeCompare(b.name);
      });
  }, [products, selectedCategory, searchQuery, getLikes]);

  const handleRequestPermission = async () => {
    const perm = await requestNotificationPermission();
    if (perm === 'granted') {
      showToast('Browser notifications enabled! You will receive live alerts.');
      sendTestNotification();
    } else if (perm === 'denied') {
      showToast('Notifications blocked in browser settings. Please allow in address bar.');
    }
  };

  const handleBaselineReset = () => {
    setConfirmModal({
      isOpen: true,
      title: 'Reset to Official Baseline',
      message: 'Reset likes to official baseline? Top 4 will have 19, 16, 12, and 8 likes; all other products will have 0 likes.',
      confirmLabel: 'Reset to Baseline',
      cancelLabel: 'Cancel',
      variant: 'warning',
      onConfirm: () => {
        resetToOfficialBaseline(products);
        setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        showToast('Likes reset: 19, 16, 12, 8 for Top 4, 0 for all others.');
      },
    });
  };

  const handleZeroReset = () => {
    setConfirmModal({
      isOpen: true,
      title: 'Reset All Likes to Zero',
      message: 'Make ALL product likes strictly ZERO (0) across the entire store? This will immediately sync to all devices.',
      confirmLabel: 'Make All 0',
      cancelLabel: 'Cancel',
      variant: 'danger',
      onConfirm: () => {
        resetAllLikesToZero(products);
        setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        showToast('All product likes reset strictly to 0.');
      },
    });
  };

  const formatTimestamp = (ts: number) => {
    const diff = Date.now() - ts;
    if (diff < 5000) return 'Just now';
    if (diff < 60000) return `${Math.floor(diff / 1000)}s ago`;
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  return (
    <div className="space-y-6">
      {/* 1. NOTIFICATION & AUDIO PERMISSION CONTROL CENTER (MOBILE PHONE & DESKTOP) */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#3B2219]/10 shadow-2xs space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Status Details */}
          <div className="flex items-start gap-3.5">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border ${
              notificationPermission === 'granted'
                ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                : notificationPermission === 'denied'
                ? 'bg-rose-50 text-rose-600 border-rose-200'
                : 'bg-amber-50 text-amber-600 border-amber-200'
            }`}>
              {notificationPermission === 'granted' ? (
                <BellRing className="w-6 h-6 animate-pulse" />
              ) : notificationPermission === 'denied' ? (
                <BellOff className="w-6 h-6" />
              ) : (
                <Smartphone className="w-6 h-6 text-[#3D4A2B]" />
              )}
            </div>

            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="font-geo font-black text-sm sm:text-base uppercase text-[#3B2219] tracking-tight">
                  Mobile Phone & Desktop Live Notifications
                </h4>
                {notificationPermission === 'granted' ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-geo font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                    PHONE & BROWSER ACTIVE
                  </span>
                ) : notificationPermission === 'denied' ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-geo font-black bg-rose-100 text-rose-800 border border-rose-200">
                    BLOCKED BY BROWSER
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-geo font-black bg-amber-100 text-amber-800 border border-amber-200">
                    TAP TO ACTIVATE
                  </span>
                )}
              </div>

              <p className="text-xs text-[#3B2219]/70 mt-1 max-w-2xl leading-relaxed">
                {notificationPermission === 'granted'
                  ? 'Active: Whenever a customer likes a product or places an order, your phone will vibrate, play the cafe chime, and show a notification banner with full details.'
                  : notificationPermission === 'denied'
                  ? 'Notifications are blocked in browser settings. On iPhone or Android, tap the lock or site settings icon in the address bar to allow Notifications.'
                  : 'Enable mobile notifications so your phone vibrates and alerts you with a chime whenever customers interact with your products.'}
              </p>

              {/* Hardware & Feature Readiness Badges */}
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#FAF7F2] rounded-md border border-[#3B2219]/10 text-[10px] font-geo font-bold text-[#3B2219]/80">
                  <Smartphone className="w-3 h-3 text-[#3D4A2B]" />
                  Service Worker Mobile Push: Ready
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#FAF7F2] rounded-md border border-[#3B2219]/10 text-[10px] font-geo font-bold text-[#3B2219]/80">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  Tactile Phone Vibration: Active
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#FAF7F2] rounded-md border border-[#3B2219]/10 text-[10px] font-geo font-bold text-[#3B2219]/80">
                  {isSoundEnabled ? (
                    <Volume2 className="w-3 h-3 text-amber-700" />
                  ) : (
                    <VolumeX className="w-3 h-3 text-[#3B2219]/40" />
                  )}
                  Sound Chime: {isSoundEnabled ? 'On' : 'Muted'}
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {notificationPermission !== 'granted' && (
              <button
                type="button"
                id="admin-enable-notif-btn"
                onClick={handleRequestPermission}
                className="px-4 py-2.5 bg-[#3D4A2B] hover:bg-[#2B381F] text-white rounded-xl font-geo text-xs font-black uppercase tracking-wider flex items-center gap-2 shadow-xs hover:scale-105 active:scale-95 transition-all cursor-pointer"
              >
                <Bell className="w-4 h-4 text-[#D4AF37]" />
                <span>Enable Phone Notifications</span>
              </button>
            )}

            <button
              type="button"
              id="admin-test-notif-btn"
              onClick={() => {
                sendTestNotification();
                showToast('🔔 Test notification & phone vibration fired!');
              }}
              className="px-3.5 py-2.5 bg-[#FAF7F2] hover:bg-[#EFEAE1] text-[#3B2219] border border-[#3B2219]/15 rounded-xl font-geo text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer hover:scale-105 active:scale-95"
              title="Vibrates phone, plays audio chime, and triggers push notification"
            >
              <Smartphone className="w-3.5 h-3.5 text-emerald-600" />
              <span>Test on My Phone</span>
            </button>

            {/* Audio Toggle */}
            <button
              type="button"
              id="admin-toggle-sound-btn"
              onClick={() => {
                toggleSound();
                showToast(isSoundEnabled ? 'Chime sound muted' : 'Chime sound enabled');
              }}
              className={`px-3.5 py-2.5 rounded-xl font-geo text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 border transition-all cursor-pointer ${
                isSoundEnabled
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : 'bg-[#FAF7F2] border-[#3B2219]/10 text-[#3B2219]/50'
              }`}
              title={isSoundEnabled ? 'Mute luxury cafe chime' : 'Enable luxury cafe chime'}
            >
              {isSoundEnabled ? (
                <>
                  <Volume2 className="w-3.5 h-3.5 text-amber-700" />
                  <span>Chime On</span>
                </>
              ) : (
                <>
                  <VolumeX className="w-3.5 h-3.5" />
                  <span>Chime Off</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Dedicated WhatsApp & Direct Phone Alert Section */}
        <div className="pt-4 border-t border-[#3B2219]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#FAF7F2]/60 p-4 rounded-2xl">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-emerald-600" />
              <span className="font-geo font-bold text-xs uppercase text-[#3B2219]">
                Admin Phone & WhatsApp Alerts Hub
              </span>
            </div>
            <p className="text-[11px] text-[#3B2219]/70 max-w-xl leading-normal">
              Enter your mobile phone number with country code (e.g. <span className="font-mono text-[#3B2219] font-bold">+961 70 123456</span>) to receive direct instant alerts on your phone.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <input
                type="tel"
                value={phoneInput}
                onChange={(e) => {
                  setPhoneInput(e.target.value);
                  setPhoneSaved(false);
                }}
                placeholder="+961 70 000000"
                className="px-3 py-2 bg-white rounded-xl border border-[#3B2219]/15 font-geo text-xs text-[#3B2219] w-40 sm:w-48 focus:ring-2 focus:ring-[#3B2219] focus:outline-hidden"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setAdminPhone(phoneInput);
                setPhoneSaved(true);
                showToast(`Phone number saved: ${phoneInput}`);
                setTimeout(() => setPhoneSaved(false), 2500);
              }}
              className="px-3 py-2 bg-[#3B2219] hover:bg-[#27140e] text-white rounded-xl font-geo text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
            >
              {phoneSaved ? 'Saved!' : 'Save Phone'}
            </button>

            <button
              type="button"
              onClick={() => {
                if (!phoneInput) {
                  showToast('Please enter your phone number first.');
                  return;
                }
                setAdminPhone(phoneInput);
                sendWhatsAppAlert(
                  `🔔 Oliva Coffee Alert: Test notification received successfully on your phone! Live alerts and customer activity are connected.`,
                  phoneInput
                );
                showToast('Opening WhatsApp test alert...');
              }}
              className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-geo text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Opens WhatsApp with a test alert to your phone number"
            >
              <Send className="w-3 h-3" />
              <span>Send WhatsApp to Phone</span>
            </button>
          </div>
        </div>

        {/* Mobile Setup Quick Guidance */}
        <div className="flex items-center gap-2 p-3 bg-amber-50/70 border border-amber-200/60 rounded-xl text-[11px] text-amber-900 font-geo">
          <Info className="w-4 h-4 text-amber-700 shrink-0" />
          <span>
            <strong className="font-bold">Phone tip:</strong> On iPhone/iOS, tap the Safari Share icon and select <strong className="underline">"Add to Home Screen"</strong> to receive push notifications 24/7. On Android, tap "Enable Phone Notifications" above.
          </span>
        </div>
      </div>

      {/* 2. TOP SELL LIVE LEADERBOARD (19, 16, 12, 8) */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#3B2219]/10 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#D4AF37]" />
              <h4 className="font-geo font-black text-sm sm:text-base uppercase text-[#3B2219] tracking-tight">
                Top Sell Live Standings (Top 4 Products)
              </h4>
            </div>
            <p className="text-[11px] text-[#3B2219]/60 mt-0.5">
              Strict rules: Rank #1 (19 likes), #2 (16 likes), #3 (12 likes), #4 (8 likes). No ties permitted.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleBaselineReset}
              className="px-3 py-1.5 bg-[#FAF7F2] hover:bg-[#EFEAE1] text-[#3B2219] border border-[#3B2219]/15 rounded-xl font-geo text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Reset Top Sell to 19, 16, 12, 8 and all other products to 0"
            >
              <RotateCcw className="w-3 h-3 text-[#3D4A2B]" />
              <span>Reset to Baseline (19, 16, 12, 8)</span>
            </button>

            <button
              type="button"
              onClick={handleZeroReset}
              className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl font-geo text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Reset all likes across entire store to 0"
            >
              <Trash2 className="w-3 h-3 text-rose-600" />
              <span>Make All 0</span>
            </button>
          </div>
        </div>

        {/* 4 Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {topSellEntries.map((entry, idx) => {
            const rankBadges = [
              { label: 'Rank #1 • Best Seller', color: 'bg-amber-100 text-amber-900 border-amber-300' },
              { label: 'Rank #2 • Trending', color: 'bg-slate-100 text-slate-800 border-slate-300' },
              { label: 'Rank #3 • Popular', color: 'bg-orange-100 text-orange-900 border-orange-300' },
              { label: 'Rank #4 • Top Pick', color: 'bg-emerald-100 text-emerald-900 border-emerald-300' },
            ];
            const badge = rankBadges[idx] || { label: `Rank #${idx + 1}`, color: 'bg-gray-100 text-gray-800 border-gray-200' };

            return (
              <div
                key={entry.item.id}
                className="bg-[#FAF7F2] rounded-2xl p-3.5 border border-[#3B2219]/10 flex items-center gap-3 relative group"
              >
                <div className="w-14 h-14 rounded-xl bg-white border border-[#3B2219]/10 flex items-center justify-center overflow-hidden shrink-0">
                  <img
                    src={entry.item.image || '/logo.png'}
                    alt={entry.item.name}
                    className="max-h-full max-w-full object-contain filter drop-shadow-xs"
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <span className={`inline-block text-[9px] font-geo font-black uppercase px-2 py-0.2 rounded-full border mb-1 ${badge.color}`}>
                    {badge.label}
                  </span>
                  <h5 className="font-geo font-bold text-xs text-[#3B2219] truncate">
                    {entry.item.name}
                  </h5>
                  <div className="flex items-center justify-between mt-1 pt-1 border-t border-[#3B2219]/10">
                    <span className="font-geo text-[11px] font-black text-[#A77958]">
                      {formatPrice(entry.item.price)}
                    </span>
                    <span className="font-geo text-xs font-black text-rose-600 flex items-center gap-1">
                      <Heart className="w-3 h-3 fill-rose-500 text-rose-500" />
                      <span>{entry.likes} likes</span>
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. SWITCHER: LIVE FEED vs FULL CATALOG LIKES MANAGER */}
      <div className="flex items-center justify-between border-b border-[#3B2219]/10 pb-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveSubView('feed')}
            className={`px-3.5 py-1.5 rounded-xl font-geo text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
              activeSubView === 'feed'
                ? 'bg-[#3B2219] text-white shadow-2xs'
                : 'bg-[#FAF7F2] text-[#3B2219]/60 hover:text-[#3B2219]'
            }`}
          >
            <Radio className="w-3.5 h-3.5 text-rose-400" />
            <span>Live Activity Feed ({activityLog.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubView('catalog')}
            className={`px-3.5 py-1.5 rounded-xl font-geo text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
              activeSubView === 'catalog'
                ? 'bg-[#3B2219] text-white shadow-2xs'
                : 'bg-[#FAF7F2] text-[#3B2219]/60 hover:text-[#3B2219]'
            }`}
          >
            <Heart className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>Manage All Likes ({products.length} Items • {totalLikesAll} Total Likes)</span>
          </button>
        </div>

        {activeSubView === 'feed' && activityLog.length > 0 && (
          <button
            type="button"
            onClick={() => {
              clearActivityLog();
              showToast('Activity log cleared');
            }}
            className="text-[11px] font-geo font-bold text-rose-600 hover:text-rose-800 flex items-center gap-1 cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
            <span>Clear Log</span>
          </button>
        )}
      </div>

      {/* SUBVIEW A: REAL-TIME ACTIVITY FEED */}
      {activeSubView === 'feed' && (
        <div className="bg-white rounded-3xl p-5 border border-[#3B2219]/10 shadow-2xs">
          {activityLog.length === 0 ? (
            <div className="py-12 text-center text-[#3B2219]/60">
              <Heart className="w-10 h-10 mx-auto mb-2 text-rose-300 stroke-[1.5]" />
              <p className="font-geo font-bold text-sm text-[#3B2219]">
                Live Likes Stream is Running
              </p>
              <p className="text-xs text-[#3B2219]/60 max-w-md mx-auto mt-1">
                Whenever someone taps the heart icon on any product in the store or mobile view, it will instantly appear right here in real time!
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              <AnimatePresence initial={false}>
                {activityLog.map((event) => {
                  const isLike = event.type === 'like';
                  return (
                    <motion.div
                      key={event.id}
                      initial={{ opacity: 0, y: -10, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ duration: 0.25 }}
                      className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
                        isLike
                          ? 'bg-emerald-50/40 border-emerald-200/60'
                          : 'bg-rose-50/30 border-rose-200/50'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-xl bg-white border border-[#3B2219]/10 flex items-center justify-center overflow-hidden shrink-0">
                          <img
                            src={event.productImage || '/logo.png'}
                            alt={event.productName}
                            className="max-h-full max-w-full object-contain filter drop-shadow-xs"
                          />
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-geo font-black text-xs sm:text-sm text-[#3B2219] truncate">
                              {event.productName}
                            </span>
                            <span className="text-[10px] font-geo font-bold text-[#3B2219]/50 px-2 py-0.2 bg-white rounded-full border border-[#3B2219]/10">
                              {event.category}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#3B2219]/60 mt-0.5">
                            {isLike ? (
                              <span className="text-emerald-700 font-bold">
                                Customer liked this item • Added to favorites
                              </span>
                            ) : (
                              <span className="text-rose-600 font-bold">
                                Customer unliked this item • Removed from favorites
                              </span>
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="flex items-center justify-end gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-geo font-black uppercase ${
                              isLike
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            <Heart className="w-3 h-3 fill-current" />
                            <span>{isLike ? '+1' : '-1'}</span>
                          </span>
                          <span className="font-geo font-black text-xs sm:text-sm text-[#3B2219]">
                            {event.newLikesCount} likes
                          </span>
                        </div>
                        <span className="text-[10px] text-[#3B2219]/40 font-geo block mt-0.5">
                          {formatTimestamp(event.timestamp)}
                        </span>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </div>
      )}

      {/* SUBVIEW B: FULL CATALOG LIVE LIKES MANAGER */}
      {activeSubView === 'catalog' && (
        <div className="space-y-4">
          {/* Filter & Search Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-[#3B2219]/10 shadow-2xs">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#3B2219]/40" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products to view or adjust likes..."
                className="w-full pl-9 pr-3 py-2 bg-[#FAF7F2] rounded-xl border border-[#3B2219]/15 font-geo text-xs focus:ring-2 focus:ring-[#3B2219] focus:outline-hidden"
              />
            </div>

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
          </div>

          {/* Products Table */}
          <div className="bg-white rounded-2xl border border-[#3B2219]/10 overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAF7F2] border-b border-[#3B2219]/10 font-geo text-[10px] font-black uppercase text-[#3B2219]/70 tracking-wider">
                    <th className="p-3.5">Product</th>
                    <th className="p-3.5">Category</th>
                    <th className="p-3.5">Price</th>
                    <th className="p-3.5 text-center">Live Likes</th>
                    <th className="p-3.5 text-right">Admin Adjust Likes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#3B2219]/5 text-xs font-geo">
                  {filteredProducts.map((item) => {
                    const currentLikes = getLikes(item.id);
                    const isTop4 = topSellEntries.some((e) => e.item.id === item.id);
                    const rankIdx = topSellEntries.findIndex((e) => e.item.id === item.id);

                    return (
                      <tr key={item.id} className="hover:bg-[#FAF7F2]/60 transition-colors">
                        <td className="p-3.5">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-[#FAF7F2] border border-[#3B2219]/10 flex items-center justify-center overflow-hidden shrink-0">
                              <img
                                src={item.image || '/logo.png'}
                                alt={item.name}
                                className="max-h-full max-w-full object-contain filter drop-shadow-xs"
                              />
                            </div>
                            <div>
                              <div className="font-black text-sm text-[#3B2219] flex items-center gap-1.5">
                                <span>{item.name}</span>
                                {isTop4 && (
                                  <span className="bg-amber-100 text-amber-900 text-[9px] px-2 py-0.2 rounded-full font-bold border border-amber-300">
                                    Top #{rankIdx + 1}
                                  </span>
                                )}
                              </div>
                              <span className="font-script text-xs text-[#A77958] italic block">
                                {item.italianName}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td className="p-3.5">
                          <span className="px-2.5 py-1 rounded-full bg-[#3B2219]/5 border border-[#3B2219]/10 font-bold text-[10px] text-[#3B2219] whitespace-nowrap">
                            {item.category}
                          </span>
                        </td>

                        <td className="p-3.5 font-bold text-[#A77958] whitespace-nowrap">
                          {formatPrice(item.price)}
                        </td>

                        <td className="p-3.5 text-center">
                          <span
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black font-geo ${
                              currentLikes > 0
                                ? 'bg-rose-50 text-rose-600 border border-rose-200'
                                : 'bg-gray-100 text-gray-500 border border-gray-200'
                            }`}
                          >
                            <Heart className={`w-3.5 h-3.5 ${currentLikes > 0 ? 'fill-rose-500 text-rose-500' : 'text-gray-400'}`} />
                            <span>{currentLikes} {currentLikes === 1 ? 'like' : 'likes'}</span>
                          </span>
                        </td>

                        <td className="p-3.5 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setProductLikes(item.id, Math.max(0, currentLikes - 1));
                                showToast(`Decremented likes for ${item.name}`);
                              }}
                              disabled={currentLikes <= 0}
                              className="w-7 h-7 rounded-lg bg-[#FAF7F2] hover:bg-[#EFEAE1] disabled:opacity-30 border border-[#3B2219]/15 flex items-center justify-center text-[#3B2219] cursor-pointer"
                              title="Decrease likes (-1)"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setProductLikes(item.id, currentLikes + 1);
                                showToast(`Incremented likes for ${item.name}`);
                              }}
                              className="w-7 h-7 rounded-lg bg-[#3D4A2B] hover:bg-[#2B381F] text-white flex items-center justify-center cursor-pointer shadow-xs"
                              title="Increase likes (+1)"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>

                            {currentLikes > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  setProductLikes(item.id, 0);
                                  showToast(`Reset likes to 0 for ${item.name}`);
                                }}
                                className="px-2 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-[10px] font-bold uppercase transition-colors cursor-pointer"
                                title="Set to 0"
                              >
                                Zero
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* In-App Confirmation Modal */}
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
