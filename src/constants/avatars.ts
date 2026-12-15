import { ImageSource } from 'expo-image';

export type AvatarCategory = 'male' | 'female' | 'symbol';

export interface AvatarOption {
  id: number;
  labelAr: string;
  category: AvatarCategory;
  source: ImageSource;
}

export const AVATARS: AvatarOption[] = [
  { id: 1, labelAr: 'أفاتار ١', category: 'male', source: require('@/assets/avatars/avatar-01.jpg') },
  { id: 2, labelAr: 'أفاتار ٢', category: 'male', source: require('@/assets/avatars/avatar-02.jpg') },
  { id: 3, labelAr: 'أفاتار ٣', category: 'male', source: require('@/assets/avatars/avatar-03.jpg') },
  { id: 4, labelAr: 'أفاتار ٤', category: 'male', source: require('@/assets/avatars/avatar-04.jpg') },
  { id: 5, labelAr: 'أفاتار ٥', category: 'male', source: require('@/assets/avatars/avatar-05.jpg') },
  { id: 6, labelAr: 'أفاتار ٦', category: 'male', source: require('@/assets/avatars/avatar-06.jpg') },
  { id: 7, labelAr: 'أفاتار ٧', category: 'male', source: require('@/assets/avatars/avatar-07.jpg') },
  { id: 8, labelAr: 'أفاتار ٨', category: 'male', source: require('@/assets/avatars/avatar-08.jpg') },
  { id: 9, labelAr: 'أفاتار ٩', category: 'male', source: require('@/assets/avatars/avatar-09.jpg') },
  { id: 10, labelAr: 'أفاتار ١٠', category: 'male', source: require('@/assets/avatars/avatar-10.jpg') },
  { id: 11, labelAr: 'أفاتار ١١', category: 'female', source: require('@/assets/avatars/avatar-11.jpg') },
  { id: 12, labelAr: 'أفاتار ١٢', category: 'female', source: require('@/assets/avatars/avatar-12.jpg') },
  { id: 13, labelAr: 'أفاتار ١٣', category: 'female', source: require('@/assets/avatars/avatar-13.jpg') },
  { id: 14, labelAr: 'أفاتار ١٤', category: 'female', source: require('@/assets/avatars/avatar-14.jpg') },
  { id: 15, labelAr: 'أفاتار ١٥', category: 'female', source: require('@/assets/avatars/avatar-15.jpg') },
  { id: 16, labelAr: 'أفاتار ١٦', category: 'female', source: require('@/assets/avatars/avatar-16.jpg') },
  { id: 17, labelAr: 'أفاتار ١٧', category: 'female', source: require('@/assets/avatars/avatar-17.jpg') },
  { id: 18, labelAr: 'أفاتار ١٨', category: 'female', source: require('@/assets/avatars/avatar-18.jpg') },
  { id: 19, labelAr: 'هلال وفانوس', category: 'symbol', source: require('@/assets/avatars/avatar-19.jpg') },
  { id: 20, labelAr: 'قبة ومصحف', category: 'symbol', source: require('@/assets/avatars/avatar-20.jpg') },
];

export const DEFAULT_MALE_AVATAR_ID = 1;
export const DEFAULT_FEMALE_AVATAR_ID = 11;

export function getAvatarById(avatarId?: number | null): AvatarOption {
  const safeId =
    typeof avatarId === 'number' && avatarId >= 1 && avatarId <= AVATARS.length
      ? Math.round(avatarId)
      : 1;
  return AVATARS[safeId - 1] ?? AVATARS[0];
}
