import React, { useState } from 'react';
import { useProducts } from '../../context/ProductContext';
import { useLikes, INITIAL_LIKE_COUNTS } from '../../context/LikesContext';
import { supabaseService } from '../../services/supabaseService';
import { ConfirmModal } from './ConfirmModal';
import { 
  Database, 
  Key, 
  ExternalLink, 
  Copy, 
  Check, 
  RefreshCw, 
  UploadCloud, 
  DownloadCloud, 
  Download,
  CheckCircle2, 
  AlertCircle, 
  Zap, 
  Code, 
  Terminal, 
  HelpCircle,
  Radio,
  Eye,
  EyeOff,
  Smartphone,
  Heart,
  Bell,
  Share2
} from 'lucide-react';

interface AdminSupabaseTabProps {
  showToast: (msg: string) => void;
}

export const AdminSupabaseTab: React.FC<AdminSupabaseTabProps> = ({ showToast }) => {
  const { 
    supabaseConfig, 
    supabaseStatus, 
    supabaseStatusMessage, 
    saveSupabaseConfig, 
    testSupabaseConnection, 
    pushAllToSupabase, 
    pullFromSupabase,
    getSupabaseSchemaSql,
    products
  } = useProducts();

  const { likesMap, resetToOfficialBaseline, resetAllLikesToZero, toggleLike } = useLikes();

  // Local form inputs
  const [urlInput, setUrlInput] = useState(supabaseConfig.url || '');
  const [keyInput, setKeyInput] = useState(supabaseConfig.anonKey || '');
  const [showKey, setShowKey] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [isPushing, setIsPushing] = useState(false);
  const [isPulling, setIsPulling] = useState(false);
  const [isSyncingLikes, setIsSyncingLikes] = useState(false);

  // Mobile Link copy state
  const [copiedMobileLink, setCopiedMobileLink] = useState(false);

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

  // SQL code viewer tab
  const [sqlTab, setSqlTab] = useState<'schema' | 'full' | 'seed'>('schema');
  const [copiedSchema, setCopiedSchema] = useState(false);
  const [copiedFull, setCopiedFull] = useState(false);
  const [copiedSeed, setCopiedSeed] = useState(false);

  // Derive dashboard project link
  const projectRefMatch = urlInput.match(/https:\/\/([a-z0-9-]+)\.supabase\.co/i);
  const projectRef = projectRefMatch ? projectRefMatch[1] : null;
  const supabaseDashboardUrl = projectRef 
    ? `https://supabase.com/dashboard/project/${projectRef}`
    : 'https://supabase.com/dashboard';
  const supabaseSqlEditorUrl = projectRef 
    ? `https://supabase.com/dashboard/project/${projectRef}/sql/new`
    : 'https://supabase.com/dashboard';

  const handleSaveAndConnect = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsSaving(true);

    try {
      const res = await saveSupabaseConfig(urlInput, keyInput);
      if (res.success) {
        showToast('Supabase configuration saved & verified! Real-time sync active across all devices.');
      } else {
        showToast(res.error || 'Failed to connect to Supabase');
      }
    } catch (err: any) {
      showToast(`Error: ${err.message || 'Failed to save'}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleTestConnection = async () => {
    setIsTesting(true);
    try {
      const res = await testSupabaseConnection();
      showToast(res.message);
    } catch (err: any) {
      showToast(`Test failed: ${err.message || 'Network error'}`);
    } finally {
      setIsTesting(false);
    }
  };

  const handleDisconnect = () => {
    setConfirmModal({
      isOpen: true,
      title: 'Disconnect from Supabase',
      message: 'Disconnect from Supabase? The website will fall back to local browser storage mode.',
      confirmLabel: 'Disconnect',
      cancelLabel: 'Keep Connected',
      variant: 'warning',
      onConfirm: async () => {
        setUrlInput('');
        setKeyInput('');
        await saveSupabaseConfig('', '');
        setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        showToast('Disconnected from Supabase. App is now in local storage mode.');
      },
    });
  };

  const handlePushAll = () => {
    setConfirmModal({
      isOpen: true,
      title: 'Push All Products to Supabase',
      message: `Push all ${products.length} products to Supabase? This will insert/update items and their baseline likes across all connected devices.`,
      confirmLabel: 'Push All Now',
      cancelLabel: 'Cancel',
      variant: 'info',
      onConfirm: async () => {
        setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        setIsPushing(true);
        try {
          const productsWithLikes = products.map((p) => ({
            ...p,
            likes: likesMap[p.id] ?? INITIAL_LIKE_COUNTS[p.id] ?? p.likes ?? 0,
          }));

          const res = await supabaseService.syncAllProducts(productsWithLikes);
          if (res.success) {
            showToast(`Synced ${res.count} products & likes to Supabase live database!`);
          } else {
            showToast(`Failed to push: ${res.error}`);
          }
        } catch (err: any) {
          showToast(`Push error: ${err.message}`);
        } finally {
          setIsPushing(false);
        }
      },
    });
  };

  const handlePullFromSupabase = () => {
    setConfirmModal({
      isOpen: true,
      title: 'Pull Products from Supabase',
      message: 'Pull all products from Supabase? This will refresh your menu with the remote cloud database.',
      confirmLabel: 'Pull Database',
      cancelLabel: 'Cancel',
      variant: 'info',
      onConfirm: async () => {
        setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        setIsPulling(true);
        try {
          const res = await pullFromSupabase();
          if (res.success) {
            showToast(`Pulled ${res.count} live products from Supabase!`);
          } else {
            showToast(`Failed to pull: ${res.error}`);
          }
        } catch (err: any) {
          showToast(`Pull error: ${err.message}`);
        } finally {
          setIsPulling(false);
        }
      },
    });
  };

  const handleSyncLikesToCloud = async () => {
    setIsSyncingLikes(true);
    try {
      const success = await supabaseService.resetAllLikes(products, likesMap);
      if (success) {
        showToast('All current product like counts pushed to Supabase!');
      } else {
        showToast('Failed to push likes to Supabase. Check connection.');
      }
    } catch (err: any) {
      showToast(`Error syncing likes: ${err.message}`);
    } finally {
      setIsSyncingLikes(false);
    }
  };

  const handleSendTestLiveEvent = () => {
    const testItem = products[0] || { id: 'iced-spanish-latte', name: 'Iced Spanish Latte', category: 'Cold Drinks' };
    toggleLike(testItem.id, testItem as any);
    showToast(`Toggled like on "${testItem.name}"! Check your other phone/desktop screen.`);
  };

  const getMobileSyncUrl = () => {
    if (typeof window === 'undefined') return '';
    const origin = window.location.origin;
    if (urlInput && keyInput) {
      return `${origin}/?supabase_url=${encodeURIComponent(urlInput.trim())}&supabase_key=${encodeURIComponent(keyInput.trim())}`;
    }
    return origin;
  };

  const copyMobileLink = () => {
    const url = getMobileSyncUrl();
    navigator.clipboard.writeText(url);
    setCopiedMobileLink(true);
    setTimeout(() => setCopiedMobileLink(false), 2500);
    showToast('Mobile link copied! Open this URL on your phone to instantly sync.');
  };

  const copyToClipboard = (text: string, type: 'schema' | 'full' | 'seed') => {
    navigator.clipboard.writeText(text);
    if (type === 'schema') {
      setCopiedSchema(true);
      setTimeout(() => setCopiedSchema(false), 2500);
      showToast('Setup SQL copied to clipboard! Paste it into Supabase SQL Editor.');
    } else if (type === 'full') {
      setCopiedFull(true);
      setTimeout(() => setCopiedFull(false), 2500);
      showToast('All-in-One Setup & Seed SQL copied to clipboard!');
    } else {
      setCopiedSeed(true);
      setTimeout(() => setCopiedSeed(false), 2500);
      showToast('Seed SQL copied to clipboard! Paste it into Supabase SQL Editor.');
    }
  };

  const downloadSqlFile = (content: string, filename: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Downloaded ${filename}! Run it in Supabase SQL Editor.`);
  };

  const schemaSql = getSupabaseSchemaSql();
  const seedSql = supabaseService.getSupabaseSeedSql(products, INITIAL_LIKE_COUNTS);
  const fullSql = supabaseService.getSupabaseCompleteSetupWithSeedSql(products, INITIAL_LIKE_COUNTS);

  return (
    <div className="space-y-6">
      {/* SECTION 1: HEADER & CONNECTION STATUS */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#3B2219]/10 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-[#3ECF8E]/15 flex items-center justify-center text-[#178553]">
                <Database className="w-4 h-4" />
              </span>
              <h3 className="font-geo font-black text-lg text-[#3B2219] uppercase tracking-wide">
                Supabase Real-Time Cloud Database
              </h3>
            </div>
            <p className="text-xs text-[#3B2219]/70 max-w-2xl leading-relaxed">
              Connect your live Supabase database for <strong>instant cross-device synchronization</strong>. Any change to products, prices, or customer likes on your phone or desktop updates every screen immediately without page refresh!
            </p>
          </div>

          {/* Realtime Status Indicator Badge */}
          <div className="flex items-center gap-2 self-start sm:self-center">
            {supabaseStatus === 'connected' && (
              <div className="px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-2 text-xs font-geo font-bold shadow-2xs">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                </span>
                <Radio className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
                <span>Live Realtime Sync Active</span>
              </div>
            )}

            {supabaseStatus === 'connecting' && (
              <div className="px-3.5 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 flex items-center gap-2 text-xs font-geo font-bold">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-600" />
                <span>Connecting to Supabase...</span>
              </div>
            )}

            {supabaseStatus === 'error' && (
              <div className="px-3.5 py-1.5 rounded-full bg-rose-50 border border-rose-200 text-rose-800 flex items-center gap-2 text-xs font-geo font-bold">
                <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                <span>Connection Warning</span>
              </div>
            )}

            {supabaseStatus === 'disconnected' && (
              <div className="px-3.5 py-1.5 rounded-full bg-slate-100 border border-slate-200 text-slate-700 flex items-center gap-2 text-xs font-geo font-bold">
                <span className="h-2 w-2 rounded-full bg-slate-400" />
                <span>Local Browser Mode</span>
              </div>
            )}
          </div>
        </div>

        {/* Status Message Banner */}
        <div className={`mt-4 p-3 rounded-xl border text-xs flex items-center justify-between gap-3 ${
          supabaseStatus === 'connected' 
            ? 'bg-[#3ECF8E]/10 border-[#3ECF8E]/30 text-[#178553]' 
            : supabaseStatus === 'error'
            ? 'bg-rose-50 border-rose-200 text-rose-800'
            : 'bg-[#FAF7F2] border-[#3B2219]/10 text-[#3B2219]/80'
        }`}>
          <div className="flex items-center gap-2">
            {supabaseStatus === 'connected' ? (
              <CheckCircle2 className="w-4 h-4 text-[#178553] shrink-0" />
            ) : supabaseStatus === 'error' ? (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            ) : (
              <Zap className="w-4 h-4 text-[#3D4A2B] shrink-0" />
            )}
            <span className="font-mono text-[11px] sm:text-xs">{supabaseStatusMessage}</span>
          </div>

          <div className="flex items-center gap-2">
            {projectRef && (
              <a
                href={supabaseDashboardUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="px-2.5 py-1 bg-white/80 hover:bg-white text-[#3B2219] border border-[#3B2219]/20 rounded-lg text-[11px] font-geo font-bold flex items-center gap-1 transition-colors cursor-pointer"
              >
                <span>Dashboard</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}

            {supabaseConfig.url && (
              <button
                type="button"
                onClick={handleDisconnect}
                className="px-2.5 py-1 bg-white hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-[11px] font-geo font-bold uppercase tracking-wider transition-colors cursor-pointer"
              >
                Disconnect
              </button>
            )}
          </div>
        </div>
      </div>

      {/* CROSS-DEVICE PHONE SYNC CARD */}
      <div className="bg-gradient-to-r from-[#FAF7F2] to-white p-5 sm:p-6 rounded-2xl border-2 border-[#3ECF8E]/40 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-[#3ECF8E]/20 flex items-center justify-center text-[#178553]">
              <Smartphone className="w-5 h-5" />
            </span>
            <div>
              <h4 className="font-geo font-black text-sm sm:text-base uppercase text-[#3B2219]">
                Phone & Cross-Device Instant Sync
              </h4>
              <p className="text-xs text-[#3B2219]/70">
                Pressing "Like" or making an admin edit on your phone will immediately reflect on your computer and vice-versa!
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSendTestLiveEvent}
              className="px-3 py-2 bg-[#3B2219] hover:bg-[#27140e] text-white rounded-xl text-xs font-geo font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
            >
              <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-400" />
              <span>Test Live Like</span>
            </button>

            <button
              type="button"
              onClick={copyMobileLink}
              className="px-3 py-2 bg-[#3ECF8E] hover:bg-[#34b27b] text-slate-950 rounded-xl text-xs font-geo font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
            >
              {copiedMobileLink ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
              <span>{copiedMobileLink ? 'Copied Phone Link!' : 'Copy Phone Link'}</span>
            </button>
          </div>
        </div>

        <div className="bg-white p-3 rounded-xl border border-[#3B2219]/10 text-xs text-[#3B2219]/80 space-y-1">
          <p className="font-bold flex items-center gap-1.5 text-[#3D4A2B]">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Automatic Server Sync Active</span>
          </p>
          <p className="text-[11px] leading-relaxed text-[#3B2219]/70">
            Because credentials are saved to the server configuration, <strong>any phone or desktop that visits your site automatically connects to your Supabase database</strong> without having to type in any keys!
          </p>
        </div>
      </div>

      {/* SECTION 2: CREDENTIALS INPUT FORM */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#3B2219]/10 shadow-2xs space-y-4">
        <div className="flex items-center gap-2.5">
          <Key className="w-5 h-5 text-[#3D4A2B]" />
          <h4 className="font-geo font-black text-sm sm:text-base uppercase text-[#3B2219]">
            Supabase Connection Credentials
          </h4>
        </div>
        <p className="text-xs text-[#3B2219]/70">
          Enter your Supabase project credentials. When saved, they are immediately synchronized to the server and all connected client devices.
        </p>

        <form onSubmit={handleSaveAndConnect} className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block font-geo font-bold text-xs uppercase text-[#3B2219]">
                Supabase Project URL
              </label>
              <span className="text-[10px] text-[#3B2219]/50 font-mono">
                https://&lt;project-id&gt;.supabase.co
              </span>
            </div>
            <input
              type="url"
              required
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://xyzabcdefghijklm.supabase.co"
              className="w-full px-3.5 py-2.5 bg-[#FAF7F2] rounded-xl border border-[#3B2219]/15 font-mono text-xs text-[#3B2219] focus:ring-2 focus:ring-[#3ECF8E] focus:outline-hidden"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block font-geo font-bold text-xs uppercase text-[#3B2219]">
                Supabase Anon / Public API Key
              </label>
              <button
                type="button"
                onClick={() => setShowKey(!showKey)}
                className="text-[11px] text-[#3D4A2B] font-geo font-bold flex items-center gap-1 hover:underline cursor-pointer"
              >
                {showKey ? (
                  <>
                    <EyeOff className="w-3 h-3" />
                    <span>Hide</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-3 h-3" />
                    <span>Show Key</span>
                  </>
                )}
              </button>
            </div>
            <input
              type={showKey ? 'text' : 'password'}
              required
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
              className="w-full px-3.5 py-2.5 bg-[#FAF7F2] rounded-xl border border-[#3B2219]/15 font-mono text-xs text-[#3B2219] focus:ring-2 focus:ring-[#3ECF8E] focus:outline-hidden"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={isSaving}
              className="py-2.5 px-6 bg-[#3B2219] hover:bg-[#27140e] disabled:opacity-50 text-white rounded-xl font-geo text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer shadow-xs hover:scale-[1.02] active:scale-[0.98]"
            >
              <Zap className="w-4 h-4 text-[#3ECF8E]" />
              <span>{isSaving ? 'Connecting...' : 'Save & Connect to Supabase'}</span>
            </button>

            {supabaseConfig.url && (
              <button
                type="button"
                disabled={isTesting}
                onClick={handleTestConnection}
                className="py-2.5 px-4 bg-[#FAF7F2] hover:bg-[#EFEAE1] border border-[#3B2219]/20 text-[#3B2219] rounded-xl font-geo text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isTesting ? 'animate-spin' : ''}`} />
                <span>Verify Connection</span>
              </button>
            )}
          </div>
        </form>
      </div>

      {/* SECTION 3: SYNC ACTIONS (Push / Pull Products & Likes) */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#3B2219]/10 shadow-2xs space-y-4">
        <div className="flex items-center gap-2.5">
          <Database className="w-5 h-5 text-[#3ECF8E]" />
          <h4 className="font-geo font-black text-sm sm:text-base uppercase text-[#3B2219]">
            Catalog & Likes Cloud Sync Actions
          </h4>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
          {/* Push Menu + Likes to Supabase */}
          <div className="bg-[#FAF7F2] p-4 rounded-xl border border-[#3B2219]/10 space-y-3 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-[#3B2219] font-geo font-black text-xs uppercase mb-1">
                <UploadCloud className="w-4 h-4 text-[#3D4A2B]" />
                <span>Push Products & Likes</span>
              </div>
              <p className="text-[11px] text-[#3B2219]/70 leading-relaxed">
                Uploads all <strong>{products.length} products</strong> along with their current likes to the Supabase database.
              </p>
            </div>
            <button
              type="button"
              disabled={isPushing}
              onClick={handlePushAll}
              className="w-full py-2.5 px-3 bg-[#3D4A2B] hover:bg-[#2d381f] disabled:opacity-50 text-white rounded-xl font-geo text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-xs"
            >
              <UploadCloud className="w-4 h-4" />
              <span>{isPushing ? 'Pushing Catalog...' : `Push All to Supabase`}</span>
            </button>
          </div>

          {/* Sync Likes Table */}
          <div className="bg-[#FAF7F2] p-4 rounded-xl border border-[#3B2219]/10 space-y-3 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-[#3B2219] font-geo font-black text-xs uppercase mb-1">
                <Heart className="w-4 h-4 text-rose-600" />
                <span>Sync Likes Counts Only</span>
              </div>
              <p className="text-[11px] text-[#3B2219]/70 leading-relaxed">
                Pushes all active product like counts (including Top Sell baseline) to your live database.
              </p>
            </div>
            <button
              type="button"
              disabled={isSyncingLikes}
              onClick={handleSyncLikesToCloud}
              className="w-full py-2.5 px-3 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white rounded-xl font-geo text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-xs"
            >
              <Heart className="w-4 h-4" />
              <span>{isSyncingLikes ? 'Syncing...' : 'Push Likes Map to Cloud'}</span>
            </button>
          </div>

          {/* Pull from Supabase */}
          <div className="bg-[#FAF7F2] p-4 rounded-xl border border-[#3B2219]/10 space-y-3 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-[#3B2219] font-geo font-black text-xs uppercase mb-1">
                <DownloadCloud className="w-4 h-4 text-[#3ECF8E]" />
                <span>Pull from Supabase</span>
              </div>
              <p className="text-[11px] text-[#3B2219]/70 leading-relaxed">
                Fetches all live products and likes directly from Supabase, refreshing your view immediately.
              </p>
            </div>
            <button
              type="button"
              disabled={isPulling}
              onClick={handlePullFromSupabase}
              className="w-full py-2.5 px-3 bg-white hover:bg-[#FAF7F2] border border-[#3B2219]/25 text-[#3B2219] disabled:opacity-50 rounded-xl font-geo text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-xs"
            >
              <DownloadCloud className="w-4 h-4 text-[#3ECF8E]" />
              <span>{isPulling ? 'Pulling...' : 'Pull Live Database'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* SECTION 4: RAW SQL CODE GENERATOR (For Supabase SQL Editor) */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#3B2219]/10 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Terminal className="w-5 h-5 text-[#3ECF8E]" />
            <div>
              <h4 className="font-geo font-black text-sm sm:text-base uppercase text-[#3B2219]">
                Raw SQL Code for Supabase
              </h4>
              <p className="text-xs text-[#3B2219]/70">
                Run this directly in your Supabase SQL Editor to enable instant real-time synchronization for products, likes, and activity events.
              </p>
            </div>
          </div>

          <a
            href={supabaseSqlEditorUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="px-3 py-1.5 bg-[#3ECF8E]/10 hover:bg-[#3ECF8E]/20 text-[#178553] rounded-lg font-geo text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer self-start sm:self-center"
          >
            <span>Open Supabase SQL Editor</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        {/* Code Tabs */}
        <div className="flex border-b border-[#3B2219]/10 gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setSqlTab('schema')}
            className={`pb-2 px-3 font-geo text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 border-b-2 transition-all cursor-pointer ${
              sqlTab === 'schema'
                ? 'border-[#3B2219] text-[#3B2219]'
                : 'border-transparent text-[#3B2219]/50 hover:text-[#3B2219]'
            }`}
          >
            <Code className="w-3.5 h-3.5" />
            <span>1. Complete Setup SQL (From File)</span>
          </button>
          <button
            type="button"
            onClick={() => setSqlTab('full')}
            className={`pb-2 px-3 font-geo text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 border-b-2 transition-all cursor-pointer ${
              sqlTab === 'full'
                ? 'border-[#3B2219] text-[#3B2219]'
                : 'border-transparent text-[#3B2219]/50 hover:text-[#3B2219]'
            }`}
          >
            <Zap className="w-3.5 h-3.5 text-amber-600" />
            <span>2. All-in-One: Setup + Full Menu ({products.length} Items)</span>
          </button>
          <button
            type="button"
            onClick={() => setSqlTab('seed')}
            className={`pb-2 px-3 font-geo text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 border-b-2 transition-all cursor-pointer ${
              sqlTab === 'seed'
                ? 'border-[#3B2219] text-[#3B2219]'
                : 'border-transparent text-[#3B2219]/50 hover:text-[#3B2219]'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>3. Seed Products Only ({products.length} Items)</span>
          </button>
        </div>

        {/* SQL Code Box with Copy & Download Buttons */}
        <div className="relative">
          <div className="absolute top-3 right-3 z-10 flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const currentSql = sqlTab === 'schema' ? schemaSql : sqlTab === 'full' ? fullSql : seedSql;
                const fileName = sqlTab === 'schema' ? 'supabase_setup.sql' : sqlTab === 'full' ? 'supabase_setup_full.sql' : 'supabase_seed.sql';
                downloadSqlFile(currentSql, fileName);
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-geo font-bold flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 transition-all shadow-md cursor-pointer"
              title="Download SQL file"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Download .sql</span>
            </button>

            {sqlTab === 'schema' ? (
              <button
                type="button"
                onClick={() => copyToClipboard(schemaSql, 'schema')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-geo font-bold flex items-center gap-1.5 transition-all shadow-md cursor-pointer ${
                  copiedSchema
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[#3ECF8E] hover:bg-[#34b27b] text-slate-950'
                }`}
              >
                {copiedSchema ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedSchema ? 'Copied SQL!' : 'Copy Setup SQL'}</span>
              </button>
            ) : sqlTab === 'full' ? (
              <button
                type="button"
                onClick={() => copyToClipboard(fullSql, 'full')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-geo font-bold flex items-center gap-1.5 transition-all shadow-md cursor-pointer ${
                  copiedFull
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[#3ECF8E] hover:bg-[#34b27b] text-slate-950'
                }`}
              >
                {copiedFull ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedFull ? 'Copied All-in-One!' : 'Copy All-in-One SQL'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => copyToClipboard(seedSql, 'seed')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-geo font-bold flex items-center gap-1.5 transition-all shadow-md cursor-pointer ${
                  copiedSeed
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[#3ECF8E] hover:bg-[#34b27b] text-slate-950'
                }`}
              >
                {copiedSeed ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedSeed ? 'Copied Seed SQL!' : 'Copy Seed SQL'}</span>
              </button>
            )}
          </div>

          <pre className="p-4 bg-[#1E293B] text-emerald-400 font-mono text-[11px] leading-relaxed rounded-xl overflow-x-auto max-h-[380px] border border-slate-700/60 shadow-inner">
            <code>{sqlTab === 'schema' ? schemaSql : sqlTab === 'full' ? fullSql : seedSql}</code>
          </pre>
        </div>

        <div className="flex items-start gap-2 bg-[#FAF7F2] p-3 rounded-xl border border-[#3B2219]/10 text-xs text-[#3B2219]/70">
          <HelpCircle className="w-4 h-4 text-[#3D4A2B] shrink-0 mt-0.5" />
          <p>
            <strong>Note on Realtime:</strong> The script enables Realtime on <code className="bg-white px-1 py-0.5 rounded font-mono text-[11px] text-[#3B2219]">products</code>, <code className="bg-white px-1 py-0.5 rounded font-mono text-[11px] text-[#3B2219]">product_likes</code>, <code className="bg-white px-1 py-0.5 rounded font-mono text-[11px] text-[#3B2219]">app_settings</code>, and <code className="bg-white px-1 py-0.5 rounded font-mono text-[11px] text-[#3B2219]">activity_logs</code>. This guarantees that when any customer presses "Like" or an item updates, every phone and desktop display syncs instantly.
          </p>
        </div>
      </div>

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
