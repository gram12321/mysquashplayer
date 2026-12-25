import { createElement } from 'react';
import { Image, Platform } from 'react-native';
import { localStyles as local } from '../theme/styles';

const countryCodes: Record<string, string> = {
  Australia: 'au', Canada: 'ca', Denmark: 'dk', Egypt: 'eg', England: 'gb', France: 'fr', Germany: 'de',
  India: 'in', Malaysia: 'my', 'New Zealand': 'nz', Pakistan: 'pk', Spain: 'es', 'United States': 'us',
};

// Native fallback images from https://flagpedia.net/download/api.
const nativeFlags: Record<string, number> = {
  au: require('../../assets/flags/au.png'), ca: require('../../assets/flags/ca.png'), dk: require('../../assets/flags/dk.png'),
  eg: require('../../assets/flags/eg.png'), gb: require('../../assets/flags/gb.png'), fr: require('../../assets/flags/fr.png'),
  de: require('../../assets/flags/de.png'), in: require('../../assets/flags/in.png'), my: require('../../assets/flags/my.png'),
  nz: require('../../assets/flags/nz.png'), pk: require('../../assets/flags/pk.png'), es: require('../../assets/flags/es.png'),
  us: require('../../assets/flags/us.png'),
};

export function CountryFlag({ country }: { country: string }) {
  const code = countryCodes[country];
  if (!code) return null;
  if (Platform.OS === 'web') return createElement('span', { className: `fi fi-${code}`, 'aria-hidden': true, style: { fontSize: 18 } });
  return <Image source={nativeFlags[code]} style={local.flag} accessibilityElementsHidden importantForAccessibility="no" />;
}
