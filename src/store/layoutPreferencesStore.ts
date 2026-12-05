import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { kvStorage, kvStorageSync } from './persistence';
import { DEFAULT_LIBRARY_ORDER, normalizeLibraryOrder, type LibrarySegment } from '../constants/libraryNavigation';

export type ItemLayout = 'list' | 'grid';
export type AlbumSortOrder = 'artist' | 'title';
export type SongSortOrder = 'artist' | 'title';
export type ArtistAlbumSortOrder = 'newest' | 'oldest';
export type DateFormat = 'yyyy/mm/dd' | 'yyyy/dd/mm';
/** Which cover art a song shows: the parent album's, or the track's own. */
export type SongCoverArtMode = 'album' | 'perTrack';
export type ListLength = 20 | 30 | 50 | 100;

export const LIST_LENGTH_DISPLAY_CAP = 20;

export interface LayoutPreferencesState {
  libraryOrder: LibrarySegment[];
  setLibraryOrder: (order: LibrarySegment[]) => void;
  displaySyncedLyricsInNps: boolean;
  setDisplaySyncedLyricsInNps: (value: boolean) => void;
  albumLayout: ItemLayout;
  artistLayout: ItemLayout;
  playlistLayout: ItemLayout;
  songLayout: ItemLayout;
  favSongLayout: ItemLayout;
  favAlbumLayout: ItemLayout;
  favArtistLayout: ItemLayout;
  albumSortOrder: AlbumSortOrder;
  songSortOrder: SongSortOrder;
  artistAlbumSortOrder: ArtistAlbumSortOrder;
  groupArtistReleasesByType: boolean;
  dateFormat: DateFormat;
  songCoverArtMode: SongCoverArtMode;
  showAlbumVersion: boolean;
  listLength: ListLength;
  includePartialInDownloadedFilter: boolean;
  setAlbumLayout: (layout: ItemLayout) => void;
  setArtistLayout: (layout: ItemLayout) => void;
  setPlaylistLayout: (layout: ItemLayout) => void;
  setSongLayout: (layout: ItemLayout) => void;
  setFavSongLayout: (layout: ItemLayout) => void;
  setFavAlbumLayout: (layout: ItemLayout) => void;
  setFavArtistLayout: (layout: ItemLayout) => void;
  setAlbumSortOrder: (order: AlbumSortOrder) => void;
  setSongSortOrder: (order: SongSortOrder) => void;
  setArtistAlbumSortOrder: (order: ArtistAlbumSortOrder) => void;
  setGroupArtistReleasesByType: (value: boolean) => void;
  setDateFormat: (format: DateFormat) => void;
  setSongCoverArtMode: (mode: SongCoverArtMode) => void;
  setShowAlbumVersion: (value: boolean) => void;
  setListLength: (length: ListLength) => void;
  setIncludePartialInDownloadedFilter: (value: boolean) => void;
}

const PERSIST_KEY = 'substreamer-layout-preferences';

/**
 * v1 — sancti.fi #084: adopt year/month/day dates and per-track
 * artwork for existing installations. Preserve all other preferences.
 * Subsequent versions retain their saved values.
 */
export function migrateLayoutPreferences(
  persisted: unknown,
  version: number,
): Partial<LayoutPreferencesState> {
  const saved =
    persisted && typeof persisted === 'object' && !Array.isArray(persisted)
      ? persisted as Partial<LayoutPreferencesState>
      : {};

  if (version === 0 || version === undefined) {
    return {
      ...saved,
      dateFormat: 'yyyy/mm/dd',
      songCoverArtMode: 'perTrack',
    };
  }

  return saved;
}

// Seed the flash-critical NPS preference before async store hydration finishes.
function initialSyncedLyricsPreference(): boolean {
  try {
    const raw = kvStorageSync.getItem(PERSIST_KEY);
    const value = typeof raw === 'string' ? JSON.parse(raw)?.state?.displaySyncedLyricsInNps : undefined;
    return typeof value === 'boolean' ? value : true;
  } catch {
    return true;
  }
}

export const layoutPreferencesStore = create<LayoutPreferencesState>()(
  persist(
    (set) => ({
      displaySyncedLyricsInNps: initialSyncedLyricsPreference(),
      setDisplaySyncedLyricsInNps: (displaySyncedLyricsInNps) => set({ displaySyncedLyricsInNps }),
      libraryOrder: [...DEFAULT_LIBRARY_ORDER],
    setLibraryOrder: (order) => set({ libraryOrder: normalizeLibraryOrder(order) }),
    albumLayout: 'list',
      artistLayout: 'list',
      playlistLayout: 'list',
      songLayout: 'list',
      favSongLayout: 'list',
      favAlbumLayout: 'list',
      favArtistLayout: 'list',
      albumSortOrder: 'artist',
      songSortOrder: 'title',
      artistAlbumSortOrder: 'newest',
      groupArtistReleasesByType: true,
      dateFormat: 'yyyy/mm/dd',
      songCoverArtMode: 'perTrack',
      showAlbumVersion: true,
      listLength: 20,
      includePartialInDownloadedFilter: false,
      setAlbumLayout: (albumLayout) => set({ albumLayout }),
      setArtistLayout: (artistLayout) => set({ artistLayout }),
      setPlaylistLayout: (playlistLayout) => set({ playlistLayout }),
      setSongLayout: (songLayout) => set({ songLayout }),
      setFavSongLayout: (favSongLayout) => set({ favSongLayout }),
      setFavAlbumLayout: (favAlbumLayout) => set({ favAlbumLayout }),
      setFavArtistLayout: (favArtistLayout) => set({ favArtistLayout }),
      setAlbumSortOrder: (albumSortOrder) => set({ albumSortOrder }),
      setSongSortOrder: (songSortOrder) => set({ songSortOrder }),
      setArtistAlbumSortOrder: (artistAlbumSortOrder) =>
        set({ artistAlbumSortOrder }),
      setGroupArtistReleasesByType: (groupArtistReleasesByType) => set({ groupArtistReleasesByType }),
      setDateFormat: (dateFormat) => set({ dateFormat }),
      setSongCoverArtMode: (songCoverArtMode) => set({ songCoverArtMode }),
      setShowAlbumVersion: (showAlbumVersion) => set({ showAlbumVersion }),
      setListLength: (listLength) => set({ listLength }),
      setIncludePartialInDownloadedFilter: (includePartialInDownloadedFilter) =>
        set({ includePartialInDownloadedFilter }),
    }),
    {
      name: PERSIST_KEY,
      version: 1,
      migrate: migrateLayoutPreferences,
      storage: createJSONStorage(() => kvStorage),
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<LayoutPreferencesState>;
        return { ...current, ...saved, libraryOrder: normalizeLibraryOrder(saved.libraryOrder) };
      },
      partialize: (state) => ({
        libraryOrder: state.libraryOrder,
        displaySyncedLyricsInNps: state.displaySyncedLyricsInNps,
        albumLayout: state.albumLayout,
        artistLayout: state.artistLayout,
        playlistLayout: state.playlistLayout,
        songLayout: state.songLayout,
        favSongLayout: state.favSongLayout,
        favAlbumLayout: state.favAlbumLayout,
        favArtistLayout: state.favArtistLayout,
        albumSortOrder: state.albumSortOrder,
        songSortOrder: state.songSortOrder,
        artistAlbumSortOrder: state.artistAlbumSortOrder,
        groupArtistReleasesByType: state.groupArtistReleasesByType,
        dateFormat: state.dateFormat,
        songCoverArtMode: state.songCoverArtMode,
        showAlbumVersion: state.showAlbumVersion,
        listLength: state.listLength,
        includePartialInDownloadedFilter: state.includePartialInDownloadedFilter,
      }),
    }
  )
);
