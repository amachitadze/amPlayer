import type { Translations } from '../locales';
export interface LandingCategory {
  id: 'youtube' | 'radio' | 'local' | 'world_radio' | 'podcast';
  title: string;
  subtitle: string;
  badge: string;
  statusBadge: string;
  iconType: 'youtube' | 'radio' | 'local' | 'world_radio' | 'podcast';
  
  // Styling (No drop shadows, delicate warm subtle borders & tints)
  iconBgColor: string;     // e.g. 'bg-[#E11D48]'
  accentColor: string;     // e.g. 'text-[#E11D48]'
  borderColor: string;     // subtle calm border
  hoverBorderColor: string;// subtle hover border
  bgTint: string;          // very subtle background tint
  badgeBg: string;         // status badge background
  badgeText: string;       // status badge text

  // Info Modal content
  modalTitle: string;
  modalSubtitle: string;
  modalDescription: string;
  modalFeatures: string[];
}

export interface LandingPageConfig {
  headerBadge: string;
  mainTitle: string;
  subtitle: string;
  footerText: string;
  categories: LandingCategory[];
}

/** ტექსტები მიმდინარე ენიდან იკითხება: buildLandingConfig(useT()) */
export const buildLandingConfig = (tr: Translations): LandingPageConfig => ({
  headerBadge: 'PREMIUM AUDIO PLAYER',
  mainTitle: 'avma Player',
  subtitle: tr.landingCategories.choosePreferredMode,
  footerText: tr.landingCategories.enjoyUninterruptedPlayback,
  
  categories: [
    {
      id: 'youtube',
      title: 'YouTube Music',
      subtitle: tr.landingCategories.onlinePlaylistsVideo,
      badge: tr.landingCategories.onlineMusic,
      statusBadge: 'HQ AUDIO',
      iconType: 'youtube',
      iconBgColor: 'bg-[#DC2626]',
      accentColor: 'text-[#EF4444]',
      borderColor: 'border-red-500/25 dark:border-red-500/30',
      hoverBorderColor: 'hover:border-red-500/60',
      bgTint: 'bg-red-500/[0.03] dark:bg-red-500/[0.04]',
      badgeBg: 'bg-red-500/10 border-red-500/25',
      badgeText: 'text-red-500 dark:text-red-400',
      modalTitle: 'YouTube Music',
      modalSubtitle: tr.landingCategories.onlinePlaylistsVideo,
      modalDescription: tr.landingCategories.youtubeMusicMode,
      modalFeatures: [
        tr.landingCategories.unlimitedCustomPlaylists,
        tr.landingCategories.quicklyAddShare,
        tr.landingCategories.backgroundPlaybackListening,
        tr.landingCategories.autoSleepTimer,
        tr.landingCategories.shuffleLoopModes
      ]
    },
    {
      id: 'radio',
      title: tr.common.georgianRadio,
      subtitle: tr.landingCategories.liveFmBroadcasts,
      badge: tr.landingCategories.fmStations,
      statusBadge: 'LIVE FM',
      iconType: 'radio',
      iconBgColor: 'bg-[#2563EB]',
      accentColor: 'text-[#3B82F6]',
      borderColor: 'border-blue-500/25 dark:border-blue-500/30',
      hoverBorderColor: 'hover:border-blue-500/60',
      bgTint: 'bg-blue-500/[0.03] dark:bg-blue-500/[0.04]',
      badgeBg: 'bg-blue-500/10 border-blue-500/25',
      badgeText: 'text-blue-500 dark:text-blue-400',
      modalTitle: tr.common.georgianRadio,
      modalSubtitle: tr.landingCategories.liveFmBroadcasts,
      modalDescription: tr.landingCategories.liveBroadcastsAll,
      modalFeatures: [
        tr.landingCategories.authenticAnalogFm,
        tr.landingCategories.allPopularGeorgian,
        tr.landingCategories.carModeSafe,
        tr.landingCategories.favoriteRadiosList,
        tr.landingCategories.autoSleepTimer2
      ]
    },
    {
      id: 'world_radio',
      title: tr.common.internationalRadio,
      subtitle: tr.landingCategories.spanishLatinWorld,
      badge: tr.landingCategories.globalBroadcast,
      statusBadge: 'GLOBAL LIVE',
      iconType: 'world_radio',
      iconBgColor: 'bg-[#9333EA]',
      accentColor: 'text-[#A855F7]',
      borderColor: 'border-purple-500/25 dark:border-purple-500/30',
      hoverBorderColor: 'hover:border-purple-500/60',
      bgTint: 'bg-purple-500/[0.03] dark:bg-purple-500/[0.04]',
      badgeBg: 'bg-purple-500/10 border-purple-500/25',
      badgeText: 'text-purple-500 dark:text-purple-400',
      modalTitle: tr.common.internationalRadio,
      modalSubtitle: tr.landingCategories.spanishLatinWorldGenres,
      modalDescription: tr.landingCategories.diverseCollectionWorld,
      modalFeatures: [
        tr.landingCategories.spanishSpainHits,
        tr.landingCategories.latinAmericanReggaeton,
        'Jazz & Blues, Deep House, Rock Classics, Lo-Fi, Retro',
        tr.landingCategories.globalFmTuner,
        tr.landingCategories.carModeFavorite
      ]
    },
    {
      id: 'podcast',
      title: tr.common.podcasts,
      subtitle: tr.landingCategories.rssAppleAudio,
      badge: tr.common.episodes,
      statusBadge: 'NEW EPISODES',
      iconType: 'podcast',
      iconBgColor: 'bg-[#EA580C]',
      accentColor: 'text-[#F97316]',
      borderColor: 'border-orange-500/25 dark:border-orange-500/30',
      hoverBorderColor: 'hover:border-orange-500/60',
      bgTint: 'bg-orange-500/[0.03] dark:bg-orange-500/[0.04]',
      badgeBg: 'bg-orange-500/10 border-orange-500/25',
      badgeText: 'text-orange-500 dark:text-orange-400',
      modalTitle: tr.landingCategories.podcasts2,
      modalSubtitle: tr.landingCategories.rssAudioEpisode,
      modalDescription: tr.landingCategories.listenFavoritePodcasts,
      modalFeatures: [
        tr.landingCategories.supportAnyRss,
        tr.landingCategories.onlinePodcastSearch,
        tr.landingCategories.resumePlaybackWhere,
        tr.landingCategories.seekControls10s,
        tr.landingCategories.saveFavoriteEpisodes
      ]
    },
    {
      id: 'local',
      title: tr.common.localMusic,
      subtitle: tr.landingCategories.filesDevice,
      badge: tr.landingCategories.noInternetNeeded,
      statusBadge: '100% OFFLINE',
      iconType: 'local',
      iconBgColor: 'bg-[#059669]',
      accentColor: 'text-[#10B981]',
      borderColor: 'border-emerald-500/25 dark:border-emerald-500/30',
      hoverBorderColor: 'hover:border-emerald-500/60',
      bgTint: 'bg-emerald-500/[0.03] dark:bg-emerald-500/[0.04]',
      badgeBg: 'bg-emerald-500/10 border-emerald-500/25',
      badgeText: 'text-emerald-500 dark:text-emerald-400',
      modalTitle: tr.common.localMusic,
      modalSubtitle: tr.landingCategories.deviceAudioPlayer,
      modalDescription: tr.landingCategories.listenMusicCollection,
      modalFeatures: [
        tr.landingCategories.supportsMp3Wav,
        tr.landingCategories.n100OfflineNo,
        tr.landingCategories.easyImportFolders,
        tr.landingCategories.manageLocalPlaylists,
        tr.landingCategories.cleanUninterruptedSound
      ]
    }
  ]
});
