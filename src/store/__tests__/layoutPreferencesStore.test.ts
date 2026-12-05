jest.mock('../persistence/kvStorage', () => require('../persistence/__mocks__/kvStorage'));

import { layoutPreferencesStore } from '../layoutPreferencesStore';
import { kvStorage } from '../persistence/kvStorage';

beforeEach(() => {
  layoutPreferencesStore.setState({
    albumLayout: 'list',
    artistLayout: 'list',
    playlistLayout: 'list',
    favSongLayout: 'list',
    favAlbumLayout: 'list',
    favArtistLayout: 'list',
    albumSortOrder: 'artist',
    artistAlbumSortOrder: 'newest',
    dateFormat: 'yyyy/mm/dd',
    listLength: 20,
  });
});

describe('layoutPreferencesStore', () => {
  beforeEach(() => {
    layoutPreferencesStore.getState().setShowAlbumVersion(true);
  });

  it('defaults to showing album versions', () => {
    expect(layoutPreferencesStore.getState().showAlbumVersion).toBe(true);
  });

  it('can hide and restore album versions', () => {
    layoutPreferencesStore.getState().setShowAlbumVersion(false);
    expect(layoutPreferencesStore.getState().showAlbumVersion).toBe(false);
    layoutPreferencesStore.getState().setShowAlbumVersion(true);
    expect(layoutPreferencesStore.getState().showAlbumVersion).toBe(true);
  });

  it('setAlbumLayout changes album layout', () => {
    layoutPreferencesStore.getState().setAlbumLayout('grid');
    expect(layoutPreferencesStore.getState().albumLayout).toBe('grid');
  });

  it('setArtistLayout changes artist layout', () => {
    layoutPreferencesStore.getState().setArtistLayout('grid');
    expect(layoutPreferencesStore.getState().artistLayout).toBe('grid');
  });

  it('setPlaylistLayout changes playlist layout', () => {
    layoutPreferencesStore.getState().setPlaylistLayout('grid');
    expect(layoutPreferencesStore.getState().playlistLayout).toBe('grid');
  });

  it('setFavSongLayout changes fav song layout', () => {
    layoutPreferencesStore.getState().setFavSongLayout('grid');
    expect(layoutPreferencesStore.getState().favSongLayout).toBe('grid');
  });

  it('setFavAlbumLayout changes fav album layout', () => {
    layoutPreferencesStore.getState().setFavAlbumLayout('grid');
    expect(layoutPreferencesStore.getState().favAlbumLayout).toBe('grid');
  });

  it('setFavArtistLayout changes fav artist layout', () => {
    layoutPreferencesStore.getState().setFavArtistLayout('grid');
    expect(layoutPreferencesStore.getState().favArtistLayout).toBe('grid');
  });

  it('setAlbumSortOrder changes sort order', () => {
    layoutPreferencesStore.getState().setAlbumSortOrder('title');
    expect(layoutPreferencesStore.getState().albumSortOrder).toBe('title');
  });

  it('defaults songSortOrder to title and setSongSortOrder changes it', () => {
    expect(layoutPreferencesStore.getState().songSortOrder).toBe('title');
    layoutPreferencesStore.getState().setSongSortOrder('artist');
    expect(layoutPreferencesStore.getState().songSortOrder).toBe('artist');
  });

  it('setArtistAlbumSortOrder changes artist album sort', () => {
    layoutPreferencesStore.getState().setArtistAlbumSortOrder('oldest');
    expect(layoutPreferencesStore.getState().artistAlbumSortOrder).toBe('oldest');
  });

  it('setDateFormat changes date format', () => {
    layoutPreferencesStore.getState().setDateFormat('yyyy/dd/mm');
    expect(layoutPreferencesStore.getState().dateFormat).toBe('yyyy/dd/mm');
  });

  it('has default listLength of 20', () => {
    expect(layoutPreferencesStore.getState().listLength).toBe(20);
  });

  it('setListLength changes list length', () => {
    for (const value of [30, 50, 100, 20] as const) {
      layoutPreferencesStore.getState().setListLength(value);
      expect(layoutPreferencesStore.getState().listLength).toBe(value);
    }
  });

  it('includePartialInDownloadedFilter defaults to false', () => {
    expect(layoutPreferencesStore.getState().includePartialInDownloadedFilter).toBe(false);
  });

  it('setIncludePartialInDownloadedFilter toggles the flag', () => {
    layoutPreferencesStore.getState().setIncludePartialInDownloadedFilter(true);
    expect(layoutPreferencesStore.getState().includePartialInDownloadedFilter).toBe(true);
    layoutPreferencesStore.getState().setIncludePartialInDownloadedFilter(false);
    expect(layoutPreferencesStore.getState().includePartialInDownloadedFilter).toBe(false);
  });
});


test('inline synced lyrics defaults ON, persists OFF and restores older preferences', async () => {
  expect(layoutPreferencesStore.getInitialState().displaySyncedLyricsInNps).toBe(true);
  layoutPreferencesStore.getState().setDisplaySyncedLyricsInNps(false);
  layoutPreferencesStore.setState({ displaySyncedLyricsInNps: true });
  await kvStorage.setItem('substreamer-layout-preferences', JSON.stringify({ state: { displaySyncedLyricsInNps: false }, version: 0 }));
  await layoutPreferencesStore.persist.rehydrate();
  expect(layoutPreferencesStore.getState().displaySyncedLyricsInNps).toBe(false);
  layoutPreferencesStore.setState({ displaySyncedLyricsInNps: true });
  await kvStorage.setItem('substreamer-layout-preferences', JSON.stringify({ state: { albumLayout: 'grid' }, version: 0 }));
  await layoutPreferencesStore.persist.rehydrate();
  expect(layoutPreferencesStore.getState().displaySyncedLyricsInNps).toBe(true);
});


test('saved OFF is available before asynchronous hydration or the first player render', () => {
  jest.isolateModules(() => {
    const { kvStorageSync } = require('../persistence/kvStorage');
    kvStorageSync.setItem('substreamer-layout-preferences', JSON.stringify({
      state: { displaySyncedLyricsInNps: false }, version: 0,
    }));
    const { layoutPreferencesStore: coldStore } = require('../layoutPreferencesStore');
    expect(coldStore.getInitialState().displaySyncedLyricsInNps).toBe(false);
    expect(coldStore.getState().displaySyncedLyricsInNps).toBe(false);
  });
});


test('persisted lyric preference coexists with library-order normalisation and album-version preference', async () => {
  await kvStorage.setItem('substreamer-layout-preferences', JSON.stringify({ version: 0, state: {
    displaySyncedLyricsInNps: false, showAlbumVersion: false,
    libraryOrder: ['artists', 'artists', 'invalid', 'songs'],
  } }));
  await layoutPreferencesStore.persist.rehydrate();
  expect(layoutPreferencesStore.getState()).toMatchObject({
    displaySyncedLyricsInNps: false, showAlbumVersion: false,
    libraryOrder: ['artists', 'songs', 'albums', 'playlists'],
  });
  layoutPreferencesStore.getState().setDisplaySyncedLyricsInNps(true);
  expect(layoutPreferencesStore.getState().showAlbumVersion).toBe(false);
  expect(layoutPreferencesStore.getState().libraryOrder).toEqual(['artists', 'songs', 'albums', 'playlists']);
});
describe('artist release grouping persistence', () => {
  const key = 'substreamer-layout-preferences';
  const reload = () => {
    let store!: typeof layoutPreferencesStore;
    jest.isolateModules(() => { store = require('../layoutPreferencesStore').layoutPreferencesStore; });
    return store;
  };

  it('defaults ON for a fresh installation and older preferences', async () => {
    await kvStorage.removeItem(key);
    expect(reload().getState().groupArtistReleasesByType).toBe(true);
    await kvStorage.setItem(key, JSON.stringify({ state: { artistAlbumSortOrder: 'oldest' }, version: 0 }));
    const upgraded = reload().getState();
    expect(upgraded.groupArtistReleasesByType).toBe(true);
    expect(upgraded.artistAlbumSortOrder).toBe('oldest');
  });

  it('persists OFF and ON across fresh store loads', async () => {
    layoutPreferencesStore.getState().setGroupArtistReleasesByType(false);
    expect(layoutPreferencesStore.getState().groupArtistReleasesByType).toBe(false);
    expect(reload().getState().groupArtistReleasesByType).toBe(false);
    layoutPreferencesStore.getState().setGroupArtistReleasesByType(true);
    expect(reload().getState().groupArtistReleasesByType).toBe(true);
  });
});


describe('sancti.fi #084 preference defaults and migration', () => {
  const key = 'substreamer-layout-preferences';

  it('uses the agreed defaults for a fresh installation', async () => {
    await kvStorage.removeItem(key);

    let store!: typeof layoutPreferencesStore;
    jest.isolateModules(() => {
      store = require('../layoutPreferencesStore').layoutPreferencesStore;
    });

    expect(store.getInitialState()).toMatchObject({
      dateFormat: 'yyyy/mm/dd',
      songCoverArtMode: 'perTrack',
      groupArtistReleasesByType: true,
      showAlbumVersion: true,
      displaySyncedLyricsInNps: true,
    });

    expect(store.getState()).toMatchObject({
      dateFormat: 'yyyy/mm/dd',
      songCoverArtMode: 'perTrack',
    });
  });

  it('migrates both legacy preferences and persists version 1', async () => {
    await kvStorage.setItem(key, JSON.stringify({
      version: 0,
      state: {
        dateFormat: 'yyyy/dd/mm',
        songCoverArtMode: 'album',
      },
    }));

    await layoutPreferencesStore.persist.rehydrate();

    expect(layoutPreferencesStore.getState()).toMatchObject({
      dateFormat: 'yyyy/mm/dd',
      songCoverArtMode: 'perTrack',
    });

    const saved = JSON.parse((await kvStorage.getItem(key))!);
    expect(saved.version).toBe(1);
    expect(saved.state).toMatchObject({
      dateFormat: 'yyyy/mm/dd',
      songCoverArtMode: 'perTrack',
    });
  });

  it('preserves unrelated user preferences during migration', async () => {
    const preferences = {
      albumLayout: 'grid',
      artistLayout: 'grid',
      albumSortOrder: 'title',
      artistAlbumSortOrder: 'oldest',
      groupArtistReleasesByType: false,
      showAlbumVersion: false,
      displaySyncedLyricsInNps: false,
      listLength: 50,
      includePartialInDownloadedFilter: true,
      libraryOrder: ['artists', 'songs', 'albums', 'playlists'],
    };

    await kvStorage.setItem(key, JSON.stringify({
      version: 0,
      state: {
        ...preferences,
        dateFormat: 'yyyy/dd/mm',
        songCoverArtMode: 'album',
      },
    }));

    await layoutPreferencesStore.persist.rehydrate();

    expect(layoutPreferencesStore.getState()).toMatchObject({
      ...preferences,
      dateFormat: 'yyyy/mm/dd',
      songCoverArtMode: 'perTrack',
    });
  });

  it('supplies both defaults when older preferences omit them', async () => {
    await kvStorage.setItem(key, JSON.stringify({
      version: 0,
      state: { albumLayout: 'grid' },
    }));

    await layoutPreferencesStore.persist.rehydrate();

    expect(layoutPreferencesStore.getState()).toMatchObject({
      albumLayout: 'grid',
      dateFormat: 'yyyy/mm/dd',
      songCoverArtMode: 'perTrack',
    });
  });

  it('does not repeat the migration after version 1 is persisted', async () => {
    await kvStorage.setItem(key, JSON.stringify({
      version: 0,
      state: {
        dateFormat: 'yyyy/dd/mm',
        songCoverArtMode: 'album',
      },
    }));

    await layoutPreferencesStore.persist.rehydrate();

    layoutPreferencesStore.getState().setDateFormat('yyyy/dd/mm');
    layoutPreferencesStore.getState().setSongCoverArtMode('album');

    await layoutPreferencesStore.persist.rehydrate();

    expect(layoutPreferencesStore.getState()).toMatchObject({
      dateFormat: 'yyyy/dd/mm',
      songCoverArtMode: 'album',
    });

    const saved = JSON.parse((await kvStorage.getItem(key))!);
    expect(saved.version).toBe(1);
  });

  it('restores the agreed defaults using the global reset pattern', () => {
    layoutPreferencesStore.getState().setDateFormat('yyyy/dd/mm');
    layoutPreferencesStore.getState().setSongCoverArtMode('album');

    layoutPreferencesStore.setState(
      layoutPreferencesStore.getInitialState(),
      true,
    );

    expect(layoutPreferencesStore.getState()).toMatchObject({
      dateFormat: 'yyyy/mm/dd',
      songCoverArtMode: 'perTrack',
    });
  });
});
