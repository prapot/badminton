import { renderHook, act, waitFor } from '@testing-library/react';
import { useEndlessModeManager } from '../useEndlessModeManager';
import { RegisteredPlayer } from '../../types';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';

// Mock Swal
vi.mock('sweetalert2', () => ({
  default: {
    fire: vi.fn(),
  },
}));

describe('useEndlessModeManager', () => {
  const mockPlayers: RegisteredPlayer[] = [
    { id: 1, username: 'Player 1', tpDocumentId: 'doc1', email: 'p1@test.com' },
    { id: 2, username: 'Player 2', tpDocumentId: 'doc2', email: 'p2@test.com' },
    { id: 3, username: 'Player 3', tpDocumentId: 'doc3', email: 'p3@test.com' },
    { id: 4, username: 'Player 4', tpDocumentId: 'doc4', email: 'p4@test.com' },
    { id: 5, username: 'Player 5', tpDocumentId: 'doc5', email: 'p5@test.com' },
  ];

  const defaultProps = {
    tournamentId: 't1',
    tournamentType: 'double' as const,
    players: mockPlayers,
    permanentTeamsData: [],
    blockedPartnersData: [],
    apiMatches: [],
    jwt: 'mock-jwt',
    STRAPI_BASE_URL: 'http://localhost:1337',
    refreshInfo: vi.fn(),
    showToast: vi.fn(),
    pausedPlayerIds: new Set<number>(),
    setPausedPlayerIds: vi.fn(),
    tournamentMode: 'normal' as const,
    tournamentStatus: 'in_progress',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    // useLastKnownSkills looks up levels from other tournaments; no network in tests
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({ ok: false, json: async () => ({}) })));
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('initializes with correct default state', () => {
    const { result } = renderHook(() => useEndlessModeManager(defaultProps));

    expect(result.current.pairingMode).toBe('auto');
    expect(result.current.availableCount).toBe(5);
    expect(result.current.totalCount).toBe(5);
    expect(result.current.previewMatch).toBeNull();
  });

  it('calculates next match automatically and respects team size', async () => {
    const { result } = renderHook(() => useEndlessModeManager(defaultProps));

    await act(async () => {
      await result.current.calculateNextMatch();
    });

    // A double match requires 4 players total (2 per team)
    expect(result.current.previewMatch).not.toBeNull();
    expect(result.current.previewMatch?.teamA.length).toBe(2);
    expect(result.current.previewMatch?.teamB.length).toBe(2);

    // All players in the match must be unique
    const matchPlayers = [
      ...result.current.previewMatch!.teamA.map(p => p.id),
      ...result.current.previewMatch!.teamB.map(p => p.id)
    ];
    const uniquePlayers = new Set(matchPlayers);
    expect(uniquePlayers.size).toBe(4);
  });

  it('draws from freshly fetched matches, not the stale local copy', async () => {
    // Local state says everyone is free, but another device just sent players 1-4 to court
    const liveMatch = {
      id: 1, match_no: 1, match_status: 'live',
      team_a_id: { team_players: [{ user_id: { id: 1 } }, { user_id: { id: 2 } }] },
      team_b_id: { team_players: [{ user_id: { id: 3 } }, { user_id: { id: 4 } }] },
    };
    const fetchMatches = vi.fn().mockResolvedValue([liveMatch]);
    const { result } = renderHook(() => useEndlessModeManager({ ...defaultProps, fetchMatches } as never));

    await act(async () => {
      await result.current.calculateNextMatch();
    });

    expect(fetchMatches).toHaveBeenCalledTimes(1);
    expect(result.current.previewMatch).toBeNull(); // only player 5 is actually free
  });

  it('only draws people still in the tournament; a team whose member left falls back to solo', async () => {
    // Permanent team [1, 99]: player 99 has left the tournament, so only players 1-4 remain
    const props = {
      ...defaultProps,
      players: mockPlayers.slice(0, 4),
      permanentTeamsData: [{ id: 'team-1', label: 'ทีม 1', players: [mockPlayers[0], { ...mockPlayers[0], id: 99, username: 'Left' }] }],
    };
    const { result } = renderHook(() => useEndlessModeManager(props as never));

    await act(async () => {
      await result.current.calculateNextMatch();
    });

    const ids = [...result.current.previewMatch!.teamA, ...result.current.previewMatch!.teamB].map(p => p.id).sort();
    expect(ids).toEqual([1, 2, 3, 4]); // 99 never drawn; player 1 not stuck behind the broken team
  });

  it('"สุ่มใหม่" shows a different pairing; a fresh draw starts over', async () => {
    const { result } = renderHook(() => useEndlessModeManager(defaultProps));
    const key = () => {
      const m = result.current.previewMatch!;
      return [m.teamA.map(p => p.id).sort().join('-'), m.teamB.map(p => p.id).sort().join('-')].sort().join('|');
    };

    // Fix randomness so ties always resolve the same way: only the reroll logic can change the result
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    try {
      await act(async () => { await result.current.calculateNextMatch(); });
      const seen = [key()];
      for (let i = 0; i < 3; i++) {
        await act(async () => { await result.current.calculateNextMatch({ reroll: true }); });
        seen.push(key());
      }
      expect(new Set(seen).size).toBe(4); // every reroll is new

      await act(async () => { await result.current.calculateNextMatch(); });
      expect(key()).toBe(seen[0]); // a fresh draw forgets what was shown
    } finally {
      random.mockRestore();
    }
  });

  it('lists players with no skill level, and drops those whose level is known from another tournament', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({
      ok: true,
      json: async () => ({ data: [{ skill_level: 'S', user: { id: 1 } }, { skill_level: 'BG', user: { id: 2 } }] }),
    })));
    const { result } = renderHook(() => useEndlessModeManager(defaultProps));
    await waitFor(() => expect(result.current.missingSkillPlayers.map(p => p.id)).toEqual([3, 4, 5]));
    const url = String((fetch as unknown as { mock: { calls: unknown[][] } }).mock.calls[0][0]);
    expect(decodeURIComponent(url)).toContain('filters[user][id][$in][0]=1');
  });

  it('handles toggling pause for a player', async () => {
    // To test pause, we actually need to intercept the state update which is 
    // bubbled up via the API, but since the hook tries to call an API, we just test 
    // that the function doesn't crash when called with a valid player.
    const { result } = renderHook(() => useEndlessModeManager(defaultProps));

    await act(async () => {
      await result.current.handleTogglePause(mockPlayers[0]);
    });

    // We expect no crash, and ideally a toast shown. (We mock Swal above)
    // Wait, since we don't mock fetch, it might fail silently or show an error toast.
    // This simple test just ensures the signature is correct.
    expect(typeof result.current.handleTogglePause).toBe('function');
  });

  it('correctly identifies blocked teammates', () => {
    const propsWithBlocks = {
      ...defaultProps,
      blockedPartnersData: [{ blockerId: 1, blockedId: 2 }]
    };
    const { result } = renderHook(() => useEndlessModeManager(propsWithBlocks));

    expect(result.current.isBlockedTeammates(1, 2)).toBe(true);
    expect(result.current.isBlockedTeammates(2, 1)).toBe(true);
    expect(result.current.isBlockedTeammates(1, 3)).toBe(false);
  });
});
