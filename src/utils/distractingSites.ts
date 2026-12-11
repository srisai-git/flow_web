export interface BlockedSiteMatch {
  domain: string;
  category: string;
}

const CUSTOM_SITES_KEY = 'focusflow_custom_blocked_sites';

export const CATEGORIZED_BLOCKED_SITES: Record<string, string[]> = {
  'Social Media': [
    'instagram.com',
    'facebook.com',
    'fb.com',
    'twitter.com',
    'x.com',
    'reddit.com',
    'snapchat.com',
    'tiktok.com',
    'threads.net',
    'pinterest.com',
    'linkedin.com',
    'tumblr.com',
    'quora.com',
    'discord.com',
  ],
  Gaming: [
    'poki.com',
    'crazygames.com',
    'miniclip.com',
    'y8.com',
    'kongregate.com',
    'armorgames.com',
    'coolmathgames.com',
    'roblox.com',
    'epicgames.com',
    'steampowered.com',
    'twitch.tv',
    'chess.com',
    'lichess.org',
    'krunker.io',
    'slither.io',
    'agar.io',
  ],
  'Video & OTT': [
    'youtube.com',
    'youtu.be',
    'netflix.com',
    'primevideo.com',
    'hotstar.com',
    'jiocinema.com',
    'sonyliv.com',
    'zee5.com',
    'vimeo.com',
    'dailymotion.com',
  ],
  'Other Distractions': [
    '9gag.com',
    'imgur.com',
    'espncricinfo.com',
    'cricbuzz.com',
    'dream11.com',
    'amazon.in',
    'amazon.com',
    'flipkart.com',
    'myntra.com',
    'meesho.com',
  ],
};

export function getCustomBlockedSites(): string[] {
  try {
    const raw = localStorage.getItem(CUSTOM_SITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function addCustomBlockedSite(domain: string): string[] {
  const clean = domain
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0];
  if (!clean) return getCustomBlockedSites();
  const current = new Set(getCustomBlockedSites());
  current.add(clean);
  const next = Array.from(current);
  localStorage.setItem(CUSTOM_SITES_KEY, JSON.stringify(next));
  return next;
}

export function removeCustomBlockedSite(domain: string): string[] {
  const next = getCustomBlockedSites().filter((d) => d !== domain.toLowerCase());
  localStorage.setItem(CUSTOM_SITES_KEY, JSON.stringify(next));
  return next;
}

export function matchBlockedSite(rawUrl: string): BlockedSiteMatch | null {
  const lower = rawUrl.trim().toLowerCase();
  if (!lower) return null;

  let host = '';
  try {
    const withProto = lower.startsWith('http://') || lower.startsWith('https://') ? lower : `https://${lower}`;
    host = new URL(withProto).hostname.replace(/^www\./, '');
  } catch {
    host = lower.replace(/^www\./, '').split('/')[0];
  }

  for (const [category, domains] of Object.entries(CATEGORIZED_BLOCKED_SITES)) {
    for (const domain of domains) {
      if (host === domain || host.endsWith(`.${domain}`) || lower.includes(domain)) {
        return { domain, category };
      }
    }
  }

  for (const custom of getCustomBlockedSites()) {
    if (host === custom || host.endsWith(`.${custom}`) || lower.includes(custom)) {
      return { domain: custom, category: 'Custom Blocked' };
    }
  }

  return null;
}
