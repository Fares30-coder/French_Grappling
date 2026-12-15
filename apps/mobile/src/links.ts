import { Alert, Linking, Share } from 'react-native';
import { CONTACT_EMAIL } from '../../web/src/config';

export const SITE_URL = 'https://tatamap.fr';

export const openLink = (url: string): void => {
  Linking.openURL(url).catch(() => Alert.alert('Impossible d’ouvrir ce lien', url));
};

export const writeToUs = (subject?: string): void => {
  const query = subject ? `?subject=${encodeURIComponent(subject)}` : '';
  Linking.openURL(`mailto:${CONTACT_EMAIL}${query}`).catch(() =>
    Alert.alert('Écris-nous', CONTACT_EMAIL),
  );
};

/** Shares the site's page, on the step being shown (`?etape=`, 1-based, like the site's URLs). */
export const shareTechnique = (slug: string, name: string, stepIndex: number): void => {
  const step = stepIndex > 0 ? `?etape=${stepIndex + 1}` : '';
  void Share.share({ message: `${name} : ${SITE_URL}/techniques/${slug}${step}` });
};
