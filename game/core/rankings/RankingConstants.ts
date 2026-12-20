export const RANKING_WINDOW_WEEKS = 52;
/** PSA Squash Tour Rule Book 2025, Appendix IX. Qualifying is provisional until qualification stages are modelled separately. */
export const TIER_PLACEMENT_POINTS = {
  'Challenger 3': { champion: 60, finalist: 39, semifinalist: 24, quarterfinalist: 15, roundOf16: 9, roundOf32: 5.5, firstRound: 5.5, qualifying: 0 },
  'Challenger 6': { champion: 120, finalist: 78, semifinalist: 48, quarterfinalist: 30, roundOf16: 18, roundOf32: 11, firstRound: 11, qualifying: 0 },
  'Challenger 9': { champion: 180, finalist: 117, semifinalist: 72, quarterfinalist: 45, roundOf16: 27, roundOf32: 16.5, firstRound: 16.5, qualifying: 0 },
  'Challenger 12': { champion: 240, finalist: 156, semifinalist: 96, quarterfinalist: 60, roundOf16: 36, roundOf32: 22, firstRound: 22, qualifying: 0 },
  'Challenger 15': { champion: 300, finalist: 195, semifinalist: 120, quarterfinalist: 75, roundOf16: 45, roundOf32: 27.5, firstRound: 27.5, qualifying: 0 },
  Copper: { champion: 500, finalist: 325, semifinalist: 200, quarterfinalist: 125, roundOf16: 75, roundOf32: 46, firstRound: 46, qualifying: 0 },
  Bronze: { champion: 900, finalist: 585, semifinalist: 360, quarterfinalist: 225, roundOf16: 135, roundOf32: 82.5, firstRound: 82.5, qualifying: 0 },
  Silver: { champion: 1350, finalist: 877.5, semifinalist: 540, quarterfinalist: 337.5, roundOf16: 202.5, roundOf32: 124, firstRound: 124, qualifying: 0 },
  Gold: { champion: 1800, finalist: 1170, semifinalist: 720, quarterfinalist: 450, roundOf16: 270, roundOf32: 165, firstRound: 165, qualifying: 0 },
  Platinum: { champion: 2800, finalist: 1820, semifinalist: 1120, quarterfinalist: 700, roundOf16: 420, roundOf32: 257, firstRound: 257, qualifying: 0 },
  Diamond: { champion: 3100, finalist: 2015, semifinalist: 1240, quarterfinalist: 775, roundOf16: 465, roundOf32: 284, firstRound: 173.5, qualifying: 0 },
  'World Championships': { champion: 3500, finalist: 2275, semifinalist: 1400, quarterfinalist: 875, roundOf16: 525, roundOf32: 321, firstRound: 196, qualifying: 0 },
} as const;
