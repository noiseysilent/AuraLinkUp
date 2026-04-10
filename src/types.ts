export interface SocialLinks {
  youtube?: string;
  instagram?: string;
  tiktok?: string;
  twitter?: string;
  facebook?: string;
  roblox?: string;
  efootball?: string;
}

export type ThemeType = 'gold' | 'neon' | 'minimal' | 'dark';

export interface UserProfile {
  id: string;
  username: string;
  links: SocialLinks;
  theme: ThemeType;
  createdAt: number;
  ownerId?: string;
}
