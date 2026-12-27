import re
import os

target_files = [
    r'd:\Projects\ledger-reel-frontend\src\data\store\useAppStore.ts',
    r'd:\Projects\ledger-reel\full-stack\frontend\src\data\store\useAppStore.ts'
]

game_interfaces = """export interface GameRadarMeta {
  discoveredYear: number;
  latestReveal: string;
  window: string;
  videoUrl?: string;
  notes?: string;
  targetPrice: number;
}

export interface GameItem {
  id: number | string;
  title: string;
  platform: string;
  genre: string;
  status: 'Radar' | 'Wishlist' | 'Backlog' | 'Playing' | 'Completed' | 'Dropped' | string;
  releaseStatus: 'Released' | 'Coming Soon' | 'Upcoming';
  hours: number;
  hoursPlayed?: number;
  isOwned?: boolean;
  isRadar?: boolean;
  price?: number;
  store?: string;
  date?: string;
  purchaseDate?: string;
  startedDate: string | null;
  completedDate: string | null;
  notes?: string;
  radar?: GameRadarMeta;
  targetPrice?: number;
}

export interface GamePlayLogEntry {
  id?: string | number;
  gameTitle: string;
  started: string;
  completed: string | null;
  hours: number;
  status: string;
  date?: string;
}

export interface GamePurchase {
  id?: string | number;
  title: string;
  platform: string;
  store: string;
  price: number;
  date: string;
}"""

methods_implementation = """  fetchGamesFromDb: async () => {
    try {
      const [gRes, pRes, lRes] = await Promise.all([
        fetch('/api/games'),
        fetch('/api/games/purchases'),
        fetch('/api/games/play-logs'),
      ]);
      if (!gRes.ok) throw new Error('Games API error: ' + gRes.status);
      const gamesData = await gRes.json();
      const purchasesData = pRes.ok ? await pRes.json() : [];
      const playLogsData = lRes.ok ? await lRes.json() : [];

      if (Array.isArray(gamesData) && gamesData.length > 0) {
        set({
          gamesLib: gamesData,
          gamesPurchases: Array.isArray(purchasesData) && purchasesData.length > 0 ? purchasesData : INITIAL_GAMES_PURCHASES,
          gamesPlayLog: Array.isArray(playLogsData) && playLogsData.length > 0 ? playLogsData : get().gamesPlayLog,
          dbConnected: true,
        });
        return { success: true, count: gamesData.length };
      }
    } catch (e) {
      console.warn('[PostgreSQL Sync] Could not fetch games from backend:', e);
    }
    return { success: false, count: 0 };
  },

  addGame: (game) => {
    const tempId = game.id || (game.status === 'Radar' ? 'r_' + Date.now() : 'g_' + Date.now());
    const today = new Date().toISOString().slice(0, 10);
    const resolvedStatus = game.status || 'Backlog';
    const newGame: GameItem = {
      title: game.title || 'Untitled Game',
      platform: game.platform || 'PC',
      genre: game.genre || 'Action',
      ...game,
      id: tempId,
      status: resolvedStatus,
      isOwned: game.isOwned !== undefined ? game.isOwned : resolvedStatus !== 'Radar',
      hours: game.hours || 0,
      releaseStatus: game.releaseStatus || (resolvedStatus === 'Radar' ? 'Upcoming' : 'Released'),
      startedDate: game.startedDate || (resolvedStatus === 'Playing' ? today : null),
      completedDate: game.completedDate || (resolvedStatus === 'Completed' ? today : null),
    };

    set((state) => {
      const nextGames = [newGame, ...state.gamesLib];
      const nextPurchases = [...state.gamesPurchases];
      const nextPlayLog = [...state.gamesPlayLog];

      if (newGame.isOwned && (newGame.price || newGame.store)) {
        nextPurchases.unshift({
          id: 'p_' + tempId,
          title: newGame.title,
          platform: newGame.platform,
          store: newGame.store || 'Steam',
          price: newGame.price || 0,
          date: newGame.date || newGame.purchaseDate || today,
        });
      }

      if (newGame.status === 'Playing' || newGame.status === 'Completed' || newGame.hours > 0) {
        nextPlayLog.unshift({
          id: 'l_' + tempId,
          gameTitle: newGame.title,
          started: newGame.startedDate || today,
          completed: newGame.status === 'Completed' ? (newGame.completedDate || today) : null,
          hours: newGame.hours,
          status: newGame.status,
          date: newGame.date || today,
        });
      }

      return { gamesLib: nextGames, gamesPurchases: nextPurchases, gamesPlayLog: nextPlayLog };
    });

    fetch('/api/games', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newGame),
    })
      .then(async (res) => {
        if (res.ok) {
          const saved = await res.json();
          if (saved && saved.id) {
            set((state) => ({
              gamesLib: state.gamesLib.map((g) => (g.id === tempId ? { ...g, ...saved } : g)),
              dbConnected: true,
            }));
          }
        }
      })
      .catch((e) => console.warn('[PostgreSQL Sync] Could not save new game to backend:', e));
  },

  editGame: (id, updates) => {
    const today = new Date().toISOString().slice(0, 10);
    set((state) => {
      const prev = state.gamesLib.find((g) => g.id === id || String(g.id) === String(id));
      if (!prev) return state;
      const oldStatus = prev.status;
      const newStatus = updates.status || oldStatus;
      const nextGames = state.gamesLib.map((g) => (g.id === id || String(g.id) === String(id) ? { ...g, ...updates } : g));
      const nextPlayLog = [...state.gamesPlayLog];

      if (oldStatus !== newStatus) {
        const openEntry = nextPlayLog.find((p) => p.gameTitle === prev.title && !p.completed);
        if ((oldStatus === 'Backlog' || oldStatus === 'Wishlist' || oldStatus === 'Radar') && newStatus === 'Playing' && !openEntry) {
          nextPlayLog.unshift({ gameTitle: prev.title, started: today, completed: null, hours: updates.hours ?? prev.hours, status: 'Playing' });
        } else if (oldStatus === 'Playing' && newStatus === 'Completed') {
          if (openEntry) {
            openEntry.completed = today;
            openEntry.status = 'Completed';
          } else {
            nextPlayLog.unshift({ gameTitle: prev.title, started: prev.startedDate || today, completed: today, hours: updates.hours ?? prev.hours, status: 'Completed' });
          }
        }
      }
      return { gamesLib: nextGames, gamesPlayLog: nextPlayLog };
    });

    fetch('/api/games/' + encodeURIComponent(String(id)), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    }).catch((e) => console.warn('[PostgreSQL Sync] Could not sync game update to backend:', e));
  },

  deleteGameItem: (id) => {
    set((state) => ({
      gamesLib: state.gamesLib.filter((g) => g.id !== id && String(g.id) !== String(id)),
      activeModal: null,
    }));
    fetch('/api/games/' + encodeURIComponent(String(id)), {
      method: 'DELETE',
    }).catch((e) => console.warn('[PostgreSQL Sync] Could not delete game from backend:', e));
  },

  convertRadarToOwned: async (id, price, store) => {
    const today = new Date().toISOString().slice(0, 10);
    set((state) => {
      const nextPurchases = [...state.gamesPurchases];
      const nextGames = state.gamesLib.map((g) => {
        if (g.id === id || String(g.id) === String(id)) {
          const chosenStore = store || (g.platform.includes('PC') ? 'Steam' : g.platform.includes('PS5') ? 'PlayStation Store' : 'Microsoft Store');
          const updated: GameItem = {
            ...g,
            isOwned: true,
            isRadar: false,
            status: 'Backlog',
            price: price,
            store: chosenStore,
            date: today,
            purchaseDate: today,
            hours: 0,
            releaseStatus: 'Released',
          };
          nextPurchases.unshift({
            id: 'p_' + id,
            title: g.title,
            platform: g.platform,
            store: chosenStore,
            price: price,
            date: today,
          });
          return updated;
        }
        return g;
      });
      return { gamesLib: nextGames, gamesPurchases: nextPurchases };
    });

    try {
      await fetch('/api/games/' + encodeURIComponent(String(id)) + '/convert-to-purchased', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ price, store, date: today }),
      });
    } catch (e) {
      console.warn('[PostgreSQL Sync] Convert to purchased failed:', e);
    }
  },

  addGamePlayHours: async (id, hoursToAdd) => {
    const today = new Date().toISOString().slice(0, 10);
    set((state) => {
      const nextPlayLog = [...state.gamesPlayLog];
      const nextGames = state.gamesLib.map((g) => {
        if (g.id === id || String(g.id) === String(id)) {
          const nextHours = (g.hours || 0) + hoursToAdd;
          nextPlayLog.unshift({
            id: 'l_' + Date.now(),
            gameTitle: g.title,
            started: g.startedDate || today,
            completed: g.completedDate,
            hours: nextHours,
            status: g.status,
            date: today,
          });
          return { ...g, hours: nextHours, startedDate: g.startedDate || today };
        }
        return g;
      });
      return { gamesLib: nextGames, gamesPlayLog: nextPlayLog };
    });

    try {
      await fetch('/api/games/' + encodeURIComponent(String(id)) + '/add-hours', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hours: hoursToAdd }),
      });
    } catch (e) {
      console.warn('[PostgreSQL Sync] Add game hours failed:', e);
    }
  },

  changeGameStatus: async (id, newStatus) => {
    const today = new Date().toISOString().slice(0, 10);
    set((state) => ({
      gamesLib: state.gamesLib.map((g) => {
        if (g.id === id || String(g.id) === String(id)) {
          return {
            ...g,
            status: newStatus,
            completedDate: newStatus === 'Completed' ? (g.completedDate || today) : g.completedDate,
            startedDate: newStatus === 'Playing' ? (g.startedDate || today) : g.startedDate,
          };
        }
        return g;
      }),
    }));

    try {
      await fetch('/api/games/' + encodeURIComponent(String(id)), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
    } catch (e) {
      console.warn('[PostgreSQL Sync] Update game status failed:', e);
    }
  },

  addPlayEntry: (entry) =>
    set((state) => ({
      gamesPlayLog: [entry, ...state.gamesPlayLog],
    })),

  logGamePurchase: (purchase) =>
    set((state) => ({
      gamesPurchases: [purchase, ...state.gamesPurchases],
    })),

  toggleGameNotify: (index) =>
    set((state) => {
      const copy = [...state.gamesComingSoon];
      copy[index] = { ...copy[index], notify: !copy[index].notify };
      return { gamesComingSoon: copy };
    }),

  addGameNote: (note) =>
    set((state) => ({
      notesGames: [note, ...state.notesGames],
    })),

  deleteGameNote: (index) =>
    set((state) => {
      const copy = [...state.notesGames];
      copy.splice(index, 1);
      return { notesGames: copy };
    }),

  addGameReminder: (rem) =>
    set((state) => ({
      gamesCustomReminders: [rem, ...state.gamesCustomReminders],
    })),

  deleteGameReminder: (index) =>
    set((state) => {
      const copy = [...state.gamesCustomReminders];
      copy.splice(index, 1);
      return { gamesCustomReminders: copy };
    }),"""

for path in target_files:
    if not os.path.exists(path):
        continue
    with open(path, 'r', encoding='utf-8') as f:
        c = f.read()

    # Replace GameItem, GamePlayLogEntry, GamePurchase interfaces
    c = re.sub(
        r'export interface GameRadarMeta[\s\S]*?export interface GameComingSoon',
        game_interfaces + '\n\nexport interface GameComingSoon',
        c,
        count=1
    )
    if 'export interface GameRadarMeta' not in c:
        c = re.sub(
            r'export interface GameItem[\s\S]*?export interface GameComingSoon',
            game_interfaces + '\n\nexport interface GameComingSoon',
            c,
            count=1
        )

    # Replace methods implementation
    c = re.sub(
        r'fetchGamesFromDb: async[\s\S]*?deleteGameReminder: \(index\) =>[\s\S]*?\}\),',
        methods_implementation,
        c,
        count=1
    )

    with open(path, 'w', encoding='utf-8') as f:
        f.write(c)
    print(f"Updated {path}")
