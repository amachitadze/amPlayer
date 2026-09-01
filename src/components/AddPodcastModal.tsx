import React, { useState, useRef } from 'react';
import { 
  X, Rss, Plus, Check, Loader2, 
  HelpCircle, ChevronDown, ChevronUp, Clipboard,
  Youtube, ArrowRight, Copy, ExternalLink, Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { parsePodcastFeed, convertYouTubeHandleToRss, YouTubeRssConversionResult } from '../lib/podcastParser';
import { Podcast } from '../types/podcast';
import { useStore } from '../store/useStore';

interface AddPodcastModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPodcastAdded?: (podcast: Podcast) => void;
  initialTab?: 'add' | 'converter';
}

export const AddPodcastModal: React.FC<AddPodcastModalProps> = ({
  isOpen,
  onClose,
  onPodcastAdded,
  initialTab = 'add',
}) => {
  const addPodcast = useStore((state) => state.addPodcast);

  // Tab: 'add' | 'converter'
  const [activeTab, setActiveTab] = useState<'add' | 'converter'>(initialTab);

  React.useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  // Direct Add State
  const [urlInput, setUrlInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [showInstructions, setShowInstructions] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Converter State
  const [convertInput, setConvertInput] = useState('');
  const [isConverting, setIsConverting] = useState(false);
  const [convertError, setConvertError] = useState<string | null>(null);
  const [convertedResult, setConvertedResult] = useState<YouTubeRssConversionResult | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const convertInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handlePasteClipboard = async (target: 'add' | 'converter') => {
    setError(null);
    setConvertError(null);
    let pastedText = '';

    try {
      if (navigator.clipboard && typeof navigator.clipboard.readText === 'function') {
        pastedText = await navigator.clipboard.readText();
      }
    } catch (err) {
      console.warn('Clipboard readText failed:', err);
    }

    if (pastedText && pastedText.trim()) {
      if (target === 'add') {
        setUrlInput(pastedText.trim());
      } else {
        setConvertInput(pastedText.trim());
      }
      return;
    }

    const ref = target === 'add' ? inputRef : convertInputRef;
    if (ref.current) {
      ref.current.focus();
      ref.current.select();
    }
    const msg = 'თუ ბრაუზერმა დაბლოკა ავტომატური წვდომა, გთხოვთ ჩასვათ ხელით (Ctrl+V ან ჩააჭიროთ თითი ველს).';
    if (target === 'add') setError(msg);
    else setConvertError(msg);

    setTimeout(() => {
      setError(null);
      setConvertError(null);
    }, 4000);
  };

  const handleAddByUrl = async (feedUrlToAdd?: string, e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const targetUrl = (feedUrlToAdd || urlInput).trim();
    if (!targetUrl) {
      setError('გთხოვთ ჩასვათ პოდკასტის ან YouTube არხის ბმული');
      return;
    }

    setIsLoading(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const parsed = await parsePodcastFeed(targetUrl);
      addPodcast(parsed);
      setSuccessMessage(`„${parsed.title}“ წარმატებით დაემატა (${parsed.episodes.length} ეპიზოდი)!`);
      setUrlInput('');
      if (onPodcastAdded) onPodcastAdded(parsed);
      setTimeout(() => {
        setSuccessMessage(null);
        onClose();
      }, 1400);
    } catch (err: any) {
      console.error('Failed to parse podcast:', err);
      const rawMsg = err?.message || '';
      let friendlyError = 'პოდკასტის დამატება ვერ მოხერხდა. გადაამოწმეთ ბმული.';
      if (rawMsg.includes('abort') || rawMsg.includes('signal')) {
        friendlyError = 'ჩატვირთვის დრო ამოიწურა. გთხოვთ გადაამოწმოთ YouTube არხის ბმული ან გამოიყენოთ ქვედა YouTube RSS კონვერტერი.';
      } else if (rawMsg) {
        friendlyError = rawMsg;
      }
      setError(friendlyError);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRunConverter = async (e?: React.FormEvent, customHandle?: string) => {
    if (e) e.preventDefault();
    const query = (customHandle || convertInput).trim();
    if (!query) {
      setConvertError('გთხოვთ შეიყვანოთ YouTube არხის ბმული ან handle (მაგ: @Sasha-Katsman)');
      return;
    }

    setIsConverting(true);
    setConvertError(null);
    setConvertedResult(null);

    try {
      const res = await convertYouTubeHandleToRss(query);
      setConvertedResult(res);
    } catch (err: any) {
      setConvertError(err?.message || 'არხის საჯარო RSS ბმულის მოძიება ვერ მოხერხდა. გადაამოწმეთ სახელწოდება.');
    } finally {
      setIsConverting(false);
    }
  };

  const handleCopyRssUrl = () => {
    if (!convertedResult?.rssUrl) return;
    navigator.clipboard.writeText(convertedResult.rssUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleUseConvertedRss = () => {
    if (!convertedResult?.rssUrl) return;
    setActiveTab('add');
    setUrlInput(convertedResult.rssUrl);
    handleAddByUrl(convertedResult.rssUrl);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-xs"
      />

      {/* Modal Content */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="relative w-full max-w-lg bg-[var(--surface)] border border-[var(--border-color)] rounded-3xl p-5 sm:p-6 shadow-2xl z-10 max-h-[92vh] flex flex-col overflow-hidden text-[var(--text-main)]"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-[var(--border-color)] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-orange-600 flex items-center justify-center text-white shrink-0 shadow-sm">
              <Rss size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold">პოდკასტების მენეჯერი</h2>
              <p className="text-xs text-[var(--text-muted)]">დამატება & YouTube RSS კონვერტერი</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[var(--bg-main)] border border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-main)] flex items-center justify-center transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="grid grid-cols-2 gap-1.5 p-1 bg-[var(--bg-main)] rounded-2xl border border-[var(--border-color)] mt-3.5 shrink-0">
          <button
            onClick={() => setActiveTab('add')}
            className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'add'
                ? 'bg-[var(--surface)] text-[var(--text-main)] shadow-xs border border-[var(--border-color)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
            }`}
          >
            <Plus size={14} />
            <span>პოდკასტის დამატება</span>
          </button>

          <button
            onClick={() => setActiveTab('converter')}
            className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'converter'
                ? 'bg-red-500/10 text-red-500 border border-red-500/20 shadow-xs'
                : 'text-[var(--text-muted)] hover:text-red-500'
            }`}
          >
            <Youtube size={14} className="text-red-500" />
            <span>YouTube RSS კონვერტერი</span>
          </button>
        </div>

        {/* Status Alerts */}
        <AnimatePresence>
          {error && activeTab === 'add' && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-3 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-xs font-medium shrink-0"
            >
              {error}
            </motion.div>
          )}
          {successMessage && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-3 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-medium flex items-center gap-2 shrink-0"
            >
              <Check size={16} />
              <span>{successMessage}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto pr-0.5 space-y-4 pt-3.5">
          {activeTab === 'add' ? (
            /* TAB 1: DIRECT ADD */
            <div className="space-y-4">
              <form onSubmit={(e) => handleAddByUrl(undefined, e)} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider block">
                    პოდკასტის ან YouTube არხის ბმული
                  </label>
                  <div className="relative flex items-center">
                    <input
                      ref={inputRef}
                      type="text"
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      placeholder="მაგ: https://youtube.com/@HubermanLab ან RSS / Apple / Spotify..."
                      className="w-full py-3.5 pl-3.5 pr-24 rounded-2xl bg-[var(--bg-main)] border border-[var(--border-color)] text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)]/50 focus:outline-none focus:border-orange-500 transition-colors"
                      disabled={isLoading}
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => handlePasteClipboard('add')}
                      title="ბუფერიდან ჩასმა"
                      className="absolute right-2.5 px-2.5 py-1.5 rounded-xl bg-[var(--surface)] hover:bg-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-main)] text-xs font-semibold flex items-center gap-1 border border-[var(--border-color)] transition-colors"
                    >
                      <Clipboard size={13} />
                      <span>ჩასმა</span>
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading || !urlInput.trim()}
                  className="w-full py-3.5 px-4 rounded-2xl bg-orange-600 hover:bg-orange-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-sm active:scale-[0.99]"
                >
                  {isLoading ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      <span>პოდკასტი მუშავდება...</span>
                    </>
                  ) : (
                    <>
                      <Plus size={18} />
                      <span>პოდკასტის დამატება</span>
                    </>
                  )}
                </button>
              </form>

              {/* Quick Converter Banner */}
              <div 
                onClick={() => setActiveTab('converter')}
                className="p-3 rounded-2xl bg-red-500/5 hover:bg-red-500/10 border border-red-500/15 cursor-pointer transition-all flex items-center justify-between gap-3 group"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-red-500/10 text-red-500 flex items-center justify-center shrink-0">
                    <Youtube size={16} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[var(--text-main)] group-hover:text-red-500 transition-colors truncate">
                      გჭირდებათ YouTube Handle-ის საჯარო RSS ბმულად გადაყვანა?
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)] truncate">
                      გამოიყენეთ ინტეგრირებული YouTube RSS კონვერტერი
                    </p>
                  </div>
                </div>
                <ArrowRight size={15} className="text-[var(--text-muted)] group-hover:text-red-500 group-hover:translate-x-0.5 transition-all shrink-0" />
              </div>

              {/* Instructions Collapse */}
              <div className="rounded-2xl bg-[var(--bg-main)] border border-[var(--border-color)] p-3.5 space-y-2">
                <button
                  type="button"
                  onClick={() => setShowInstructions(!showInstructions)}
                  className="w-full flex items-center justify-between text-xs font-bold text-[var(--text-main)] hover:text-orange-500 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <HelpCircle size={16} className="text-orange-500 shrink-0" />
                    <span>მხარდაჭერილი ფორმატები და ინსტრუქცია</span>
                  </div>
                  {showInstructions ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>

                {showInstructions && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="pt-2.5 space-y-3 text-xs text-[var(--text-muted)] leading-relaxed border-t border-[var(--border-color)] mt-2"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start gap-2.5">
                        <span className="px-2 py-0.5 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400 font-bold shrink-0 text-[10px] mt-0.5">
                          YouTube
                        </span>
                        <p className="text-[11.5px] leading-relaxed">
                          დააკოპირეთ YouTube არხის ბმული ან handle (მაგ: <code>@Sasha-Katsman</code>, <code>youtube.com/@HubermanLab</code>), ან პირდაპირი XML/RSS ბმული.
                        </p>
                      </div>

                      <div className="flex items-start gap-2.5">
                        <span className="px-2 py-0.5 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400 font-bold shrink-0 text-[10px] mt-0.5">
                          Apple
                        </span>
                        <p className="text-[11.5px] leading-relaxed">
                          Apple Podcasts-ში დააჭირეთ „Share“ → „Copy Link“ და ჩასვით ბმული აქ.
                        </p>
                      </div>

                      <div className="flex items-start gap-2.5">
                        <span className="px-2 py-0.5 rounded-lg bg-orange-500/10 text-orange-600 dark:text-orange-400 font-bold shrink-0 text-[10px] mt-0.5">
                          RSS / XML
                        </span>
                        <p className="text-[11.5px] leading-relaxed">
                          პირდაპირი RSS Feed მისამართი (<code>.xml</code>, <code>.rss</code>) ან პირდაპირი აუდიო ნაკადი.
                        </p>
                      </div>
                    </div>
                  </motion.div>
                )}
              </div>
            </div>
          ) : (
            /* TAB 2: YOUTUBE RSS CONVERTER MINI-APP */
            <div className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-red-500/5 border border-red-500/15 space-y-1">
                <div className="flex items-center gap-2 text-red-500 font-bold text-xs">
                  <Sparkles size={14} />
                  <span>YouTube Channel / Handle → Public RSS XML Converter</span>
                </div>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  ჩასვით YouTube არხის ნებისმიერი Handle (მაგ. <code>@Sasha-Katsman</code> ან <code>https://youtube.com/@არხი</code>) და მიიღეთ მუდმივი საჯარო RSS/XML ბმული.
                </p>
              </div>

              {convertError && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-xs font-medium">
                  {convertError}
                </div>
              )}

              <form onSubmit={(e) => handleRunConverter(e)} className="space-y-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider block">
                    YouTube არხის სახელი ან Handle
                  </label>
                  <div className="relative flex items-center">
                    <input
                      ref={convertInputRef}
                      type="text"
                      value={convertInput}
                      onChange={(e) => setConvertInput(e.target.value)}
                      placeholder="მაგ: @Sasha-Katsman ან https://m.youtube.com/@..."
                      className="w-full py-3 pl-3.5 pr-24 rounded-2xl bg-[var(--bg-main)] border border-[var(--border-color)] text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)]/50 focus:outline-none focus:border-red-500 transition-colors"
                      disabled={isConverting}
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => handlePasteClipboard('converter')}
                      title="ბუფერიდან ჩასმა"
                      className="absolute right-2.5 px-2.5 py-1.5 rounded-xl bg-[var(--surface)] hover:bg-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-main)] text-xs font-semibold flex items-center gap-1 border border-[var(--border-color)] transition-colors"
                    >
                      <Clipboard size={13} />
                      <span>ჩასმა</span>
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isConverting || !convertInput.trim()}
                  className="w-full py-3 px-4 rounded-2xl bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-sm active:scale-[0.99]"
                >
                  {isConverting ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      <span>მოიძიება საჯარო RSS ბმული...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles size={16} />
                      <span>საჯარო RSS ბმულის მიღება</span>
                    </>
                  )}
                </button>
              </form>

              {/* Converted Result Card */}
              {convertedResult && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-4 rounded-2xl bg-[var(--bg-main)] border border-emerald-500/30 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-red-500 text-white flex items-center justify-center shrink-0">
                        <Youtube size={16} />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-xs font-bold text-[var(--text-main)] truncate">
                          {convertedResult.channelTitle || 'YouTube არხი'}
                        </h4>
                        {convertedResult.channelId && (
                          <span className="text-[10px] font-mono text-[var(--text-muted)] block truncate">
                            ID: {convertedResult.channelId}
                          </span>
                        )}
                      </div>
                    </div>

                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 text-[10px] font-bold shrink-0">
                      ნაპოვნია
                    </span>
                  </div>

                  {/* Copyable URL Display Box */}
                  <div className="p-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border-color)] space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] block">
                      საჯარო პირდაპირი RSS / XML ბმული:
                    </span>
                    <div className="text-[11px] font-mono select-all break-all text-orange-500 bg-[var(--bg-main)] p-2 rounded-lg border border-[var(--border-color)]">
                      {convertedResult.rssUrl}
                    </div>
                  </div>

                  {/* Actions for Converted URL */}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleCopyRssUrl}
                      className="py-2.5 px-3 rounded-xl bg-[var(--surface)] hover:bg-[var(--border-color)] border border-[var(--border-color)] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      {copiedLink ? (
                        <>
                          <Check size={14} className="text-emerald-500" />
                          <span className="text-emerald-500">დაკოპირდა!</span>
                        </>
                      ) : (
                        <>
                          <Copy size={14} />
                          <span>ბმულის კოპირება</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleUseConvertedRss}
                      className="py-2.5 px-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors"
                    >
                      <Plus size={14} />
                      <span>ამ არხის დამატება</span>
                    </button>
                  </div>
                </motion.div>
              )}

              {/* Quick Sample Presets */}
              <div className="space-y-2 pt-1">
                <span className="text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider block">
                  სწრაფი მაგალითები:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {['@Sasha-Katsman', '@FormulaNews', '@palitranews', '@HubermanLab'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setConvertInput(preset);
                        handleRunConverter(undefined, preset);
                      }}
                      className="px-2.5 py-1 rounded-xl bg-[var(--bg-main)] hover:bg-[var(--border-color)] border border-[var(--border-color)] text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
