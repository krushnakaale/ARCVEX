export const musicModes = ['Arcade', 'EDM', 'Phonk', 'Ambient', 'Cinematic', 'Bollywood-inspired Party'] as const;
export type MusicMode = typeof musicModes[number];
export const defaultMusicMode: MusicMode = 'Bollywood-inspired Party';
