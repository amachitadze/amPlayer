import React, { useState, useRef } from 'react';
import { 
  X, Rss, Plus, Check, Loader2, 
  HelpCircle, ChevronDown, ChevronUp, Clipboard,
  Youtube, Sparkles, Radio, Music
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { parsePodcastFeed } from '../lib/podcastParser';
import { Podcast } from '../types/podcast';
import { useStore } from '../store/useStore';

interface AddPodcastModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPodcastAdded?: (podcast: Podcast) => void;
}

export const AddPodcastModal: React.FC<AddPodcastModalProps> = ({
  isOpen,
  onClose,
  onPodcastAdded,
}) => {
  const addPodcast = useStore((state) => state.addPodcast);

  // Single Unified Input State
  const [urlInput, setUrlInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [showInstructions, setShowInstructions] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handlePasteClipboard = async () => {
    setError(null);
    let pastedText = '';

    try {
      if (navigator.clipboard && typeof navigator.clipboard.readText === 'function') {
        pastedText = await navigator.clipboard.readText();
      }
    } catch (err) {
      console.warn('Clipboard readText failed:', err);
    }

    if (pastedText && pastedText.trim()) {
      setUrlInput(pastedText.trim());
      return;
    }

    if (inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
    setError('თუ ბრაუზერმა დაბლოკა ავტომატური წვდომა, გთხოვთ ჩასვათ ხელით (Ctrl+V ან ჩააჭიროთ თითი ველს).');
    setTimeout(() => setError(null), 4000);
  };

  const handleAddPodcast = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const targetUrl = urlInput.trim();
    if (!targetUrl) {
      setError('გთხოვთ ჩასვათ YouTube არხის, RSS-ის ან პოდკასტის ბმული');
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
      if (onPodcastAdded) {
        onPodcastAdded(parsed);
      }
      setTimeout(() => {
        setSuccessMessage(null);
        onClose();
      }, 1200);
    } catch (err: any) {
      console.error('Failed to parse podcast:', err);
      const rawMsg = err?.message || '';
      let friendlyError = 'პოდკასტის დამატება ვერ მოხერხდა. გადაამოწმეთ ბმული.';
      if (rawMsg.includes('abort') || rawMsg.includes('signal') || rawMsg.includes('timeout')) {
        friendlyError = 'ჩატვირთვის დრო ამოიწურა. გთხოვთ გადაამოწმოთ YouTube არხის ან პოდკასტის ბმული.';
      } else if (rawMsg) {
        friendlyError = rawMsg;
      }
      setError(friendlyError);
    } finally {
      setIsLoading(false);
    }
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

      {/* Modal Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="relative w-full max-w-lg bg-[var(--surface)] border border-[var(--border-color)] rounded-3xl p-5 sm:p-6 shadow-2xl z-10 max-h-[92vh] flex flex-col overflow-hidden text-[var(--text-main)]"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[var(--border-color)] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-orange-600 flex items-center justify-center text-white shrink-0 shadow-sm shadow-orange-600/20">
              <Rss size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold">პოდკასტის დამატება</h2>
              <p className="text-xs text-[var(--text-muted)]">YouTube არხი / Handle, RSS Feed ან Apple Podcasts</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[var(--bg-main)] border border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-main)] flex items-center justify-center transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Status Alerts */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-3.5 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-xs font-medium shrink-0"
            >
              {error}
            </motion.div>
          )}
          {successMessage && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-3.5 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-medium flex items-center gap-2 shrink-0"
            >
              <Check size={16} />
              <span>{successMessage}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Single Form Area */}
        <div className="flex-1 overflow-y-auto pr-0.5 space-y-4 pt-4">
          <form onSubmit={handleAddPodcast} className="space-y-4">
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
                  placeholder="მაგ: https://youtube.com/@Sasha-Katsman ან RSS / Apple..."
                  className="w-full py-3.5 pl-3.5 pr-24 rounded-2xl bg-[var(--bg-main)] border border-[var(--border-color)] text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)]/50 focus:outline-none focus:border-orange-500 transition-colors"
                  disabled={isLoading}
                  autoFocus
                />
                <button
                  type="button"
                  onClick={handlePasteClipboard}
                  title="ბუფერიდან ჩასმა"
                  className="absolute right-2.5 px-2.5 py-1.5 rounded-xl bg-[var(--surface)] hover:bg-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-main)] text-xs font-semibold flex items-center gap-1 border border-[var(--border-color)] transition-colors"
                >
                  <Clipboard size={13} />
                  <span>ჩასმა</span>
                </button>
              </div>
            </div>

            {/* Supported Sources Tags */}
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="px-2 py-0.5 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400 font-bold inline-flex items-center gap-1">
                <Youtube size={12} />
                <span>YouTube არხი (@handle)</span>
              </span>
              <span className="px-2 py-0.5 rounded-lg bg-orange-500/10 text-orange-600 dark:text-orange-400 font-bold inline-flex items-center gap-1">
                <Rss size={12} />
                <span>RSS / XML</span>
              </span>
              <span className="px-2 py-0.5 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400 font-bold inline-flex items-center gap-1">
                <Radio size={12} />
                <span>Apple Podcasts</span>
              </span>
              <span className="px-2 py-0.5 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 font-bold inline-flex items-center gap-1">
                <Music size={12} />
                <span>MP3 აუდიო</span>
              </span>
            </div>

            <button
              type="submit"
              disabled={isLoading || !urlInput.trim()}
              className="w-full py-3.5 px-4 rounded-2xl bg-orange-600 hover:bg-orange-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-sm shadow-orange-600/20 active:scale-[0.99]"
            >
              {isLoading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  <span>პოდკასტი მუშავდება და ემატება...</span>
                </>
              ) : (
                <>
                  <Plus size={18} />
                  <span>პოდკასტის დამატება</span>
                </>
              )}
            </button>
          </form>

          {/* Collapsible Info Guide */}
          <div className="rounded-2xl bg-[var(--bg-main)] border border-[var(--border-color)] p-3.5 space-y-2">
            <button
              type="button"
              onClick={() => setShowInstructions(!showInstructions)}
              className="w-full flex items-center justify-between text-xs font-bold text-[var(--text-main)] hover:text-orange-500 transition-colors"
            >
              <div className="flex items-center gap-2">
                <Sparkles size={15} className="text-orange-500 shrink-0" />
                <span>ავტომატური ამოცნობის შესაძლებლობები</span>
              </div>
              {showInstructions ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>

            {showInstructions && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="pt-2.5 space-y-2.5 text-xs text-[var(--text-muted)] leading-relaxed border-t border-[var(--border-color)] mt-2"
              >
                <p className="text-[11.5px] leading-relaxed">
                  ჩასვით YouTube არხის ნებისმიერი ბმული ან handle (მაგ. <code>https://m.youtube.com/@Sasha-Katsman</code> ან <code>@Sasha-Katsman</code>) — აპლიკაცია ავტომატურად გადაიყვანს მას საჯარო RSS ნაკადად და მომენტალურად დაამატებს ყველა ეპიზოდს.
                </p>
                <p className="text-[11.5px] leading-relaxed">
                  ასევე მხარდაჭერილია Apple Podcasts-ის გაზიარების ბმულები, ნებისმიერი საჯარო RSS/XML ფიდი და პირდაპირი MP3 ბმულები.
                </p>
              </motion.div>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
};
