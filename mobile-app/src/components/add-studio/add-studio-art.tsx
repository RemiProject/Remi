import { View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type AddStudioArtKind = 'ingredient' | 'receipt' | 'barcode' | 'voice' | 'shopping' | 'quickList' | 'recipe';

/** Small original vector scenes for Add Studio. They describe each task instead of using a generic icon tile. */
export function AddStudioArt({ kind, size = 88 }: { kind: AddStudioArtKind; size?: number }) {
  const scale = size / 88;
  const art = (() => {
    switch (kind) {
      case 'ingredient': return <><Path d="M17 68c6-29 22-44 46-44 10 0 17 3 22 7-6 26-24 42-50 42-8 0-14-2-18-5Z" fill="#DDEEFF" /><Path d="M31 62 45 34l11 28H31Z" fill="#F58BAF" /><Path d="M45 34c2-10 8-16 17-18-1 9-6 15-17 18Z" fill="#62A987" /><Path d="M45 34c-8-8-15-9-21-6 5 7 12 9 21 6Z" fill="#62A987" /><Rect x="51" y="42" width="22" height="26" rx="6" fill="#FFDC55" /><Path d="M56 47h12M56 53h12M56 59h7" stroke="#17233F" strokeWidth="3" strokeLinecap="round" /></>;
      case 'receipt': return <><Circle cx="45" cy="46" r="34" fill="#FCE8DD" /><Path d="M29 20h32v49l-4-4-4 4-4-4-4 4-4-4-4 4-4-4-4 4V20Z" fill="#FFF" stroke="#17233F" strokeWidth="3" strokeLinejoin="round" /><Path d="M37 33h16M37 41h16M37 49h10" stroke="#2949D8" strokeWidth="3.5" strokeLinecap="round" /><Path d="M17 29v-8h8M65 21h8v8M17 59v8h8M73 59v8h-8" stroke="#FFB900" strokeWidth="4" strokeLinecap="round" /></>;
      case 'barcode': return <><Circle cx="44" cy="44" r="35" fill="#FFF3C7" /><Rect x="20" y="27" width="48" height="34" rx="7" fill="#FFF" stroke="#17233F" strokeWidth="3" /><Path d="M29 35v18M35 35v18M40 35v18M47 35v18M54 35v18M60 35v18" stroke="#17233F" strokeWidth="3" /><Path d="M19 65h50" stroke="#FFB900" strokeWidth="5" strokeLinecap="round" /></>;
      case 'voice': return <><Path d="M18 61c7-24 21-37 43-37 12 0 21 5 28 15-6 23-23 36-46 36-11 0-20-5-27-14Z" fill="#DDEEFF" /><Rect x="36" y="22" width="17" height="31" rx="9" fill="#2949D8" /><Path d="M29 42c0 10 6 17 16 17s16-7 16-17M45 59v11M35 70h20" stroke="#17233F" strokeWidth="3.5" strokeLinecap="round" /><Path d="M61 24l5-6M67 31l7-2M62 38l7 3" stroke="#FFB900" strokeWidth="4" strokeLinecap="round" /></>;
      case 'shopping': return <><Path d="M17 68c4-30 19-45 46-45 14 0 24 7 29 18-3 24-20 38-44 38-14 0-25-4-31-11Z" fill="#DDEEFF" /><Path d="M27 36h38l-4 31H31l-4-31Z" fill="#FFDC55" stroke="#17233F" strokeWidth="3" strokeLinejoin="round" /><Path d="M35 36c2-10 6-15 11-15s9 5 11 15" stroke="#17233F" strokeWidth="3" fill="none" strokeLinecap="round" /><Circle cx="39" cy="51" r="3" fill="#17233F" /><Circle cx="53" cy="51" r="3" fill="#17233F" /></>;
      case 'quickList': return <><Circle cx="44" cy="43" r="34" fill="#FFF3C7" /><Rect x="25" y="18" width="35" height="50" rx="7" fill="#FFF" stroke="#17233F" strokeWidth="3" /><Path d="M33 33l3 3 6-7M33 46l3 3 6-7M33 59l3 3 6-7M45 33h8M45 46h8M45 59h8" stroke="#2949D8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /><Path d="M61 62l13-16" stroke="#FFB900" strokeWidth="7" strokeLinecap="round" /></>;
      default: return <><Path d="M14 65c5-29 21-46 47-46 14 0 24 7 30 19-6 22-22 35-45 35-13 0-24-3-32-8Z" fill="#DDEEFF" /><Rect x="25" y="24" width="42" height="39" rx="7" fill="#FFF" stroke="#17233F" strokeWidth="3" /><Path d="M34 39h24M34 47h18" stroke="#2949D8" strokeWidth="3" strokeLinecap="round" /><Circle cx="36" cy="32" r="3" fill="#F58BAF" /><Circle cx="45" cy="32" r="3" fill="#FFDC55" /><Path d="M52 56c7-8 15-12 24-11" stroke="#FFB900" strokeWidth="4" strokeLinecap="round" /></>;
    }
  })();
  return <View style={{ width: size, height: size }}><Svg width={88 * scale} height={88 * scale} viewBox="0 0 88 88">{art}</Svg></View>;
}
