import { useLanguage } from '@/providers/language-provider';
import { iconRoles } from '@/theme/tokens';
import { View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useRemyTheme } from '@/theme/provider';

/**
 * One outline icon family for the whole app. Every glyph is drawn here on a 24 × 24 grid with the same
 * stroke, caps and joins, and rendered with react-native-svg. That gives identical shapes on Expo Web, Android
 * and iOS, with no font to load and no ligature text that can appear as a fallback when a font is missing.
 */
type Paint = { f?: boolean; x?: boolean; w?: number };
type Shape =
  | ({ d: string } & Paint)
  | ({ c: [number, number, number] } & Paint)
  | ({ r: [number, number, number, number, number] } & Paint);

const glyphs = {
  walking: [{c:[14,4,2]},{d:'M5 13l3-5 5-1 3 5 4 1M13 7l-2 8-6 6M11 15l5 2 2 5'}],
  distance: [{c:[5,6,2]},{c:[19,18,2]},{d:'M7 6h10a3 3 0 0 1 0 6H7a3 3 0 0 0 0 6h10'}],
  filter: [{d:'M4 7h9M17 7h3M4 17h3M11 17h9'}, {c:[15,7,2]}, {c:[9,17,2]}],
  check: [{d:'M5 12.5l4.5 4.5L19 7.5'}],
  eye: [{d:'M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z'}, {c:[12,12,2.5]}],
  eyeOff: [{d:'M3 3l18 18M10.2 6.2A9.4 9.4 0 0 1 12 6c6 0 9.5 6 9.5 6a16 16 0 0 1-2.1 2.8M6.5 6.6C3.9 8.4 2.5 12 2.5 12s3.5 6 9.5 6c1 0 1.9-.2 2.8-.5'}, {d:'M9.9 9.9a3 3 0 0 0 4.2 4.2'}],
  barcode: [{d:'M3.75 8V6A2.25 2.25 0 0 1 6 3.75h2M16 3.75h2A2.25 2.25 0 0 1 20.25 6v2M20.25 16v2A2.25 2.25 0 0 1 18 20.25h-2M8 20.25H6A2.25 2.25 0 0 1 3.75 18v-2'}, {d:'M7.9 8.25v7.5M10.4 8.25v7.5M12.7 8.25v7.5M16.1 8.25v7.5'}, {d:'M14.4 8.25v7.5',w:2.6}],
  mic: [{r:[9,3.25,6,11,3]}, {d:'M5.75 11.25a6.25 6.25 0 0 0 12.5 0M12 17.5v3.25M9.25 20.75h5.5'}, {d:'M10.75 7h2.5M10.75 9.6h2.5'}],
  sort: [{d:'M8 4v16M4.5 7.5L8 4l3.5 3.5'}, {d:'M16 20V4M12.5 16.5L16 20l3.5-3.5'}],
  home: [{d:'M4.25 10.35 10.9 4.6a1.7 1.7 0 0 1 2.2 0l6.65 5.75v8.25a2.15 2.15 0 0 1-2.15 2.15H15V16a1.5 1.5 0 0 0-1.5-1.5h-3A1.5 1.5 0 0 0 9 16v4.75H6.4a2.15 2.15 0 0 1-2.15-2.15z'}],
  kitchen: [{r:[5.5,2.75,13,18.5,3]}, {d:'M5.5 9.75h13M8.75 5.75v1.75M8.75 12.5v3'}, {c:[15.4,6,0.4]}],
  add: [{d:'M12 5.25v13.5M5.25 12h13.5'}],
  health: [{d:'M12 20s-7.5-4.5-7.5-10.2A4.1 4.1 0 0 1 12 7.2a4.1 4.1 0 0 1 7.5 2.6C19.5 15.5 12 20 12 20z'}],
  more: [{r:[4,4,7,7,2]}, {r:[13,4,7,7,2]}, {r:[4,13,7,7,2]}, {c:[16.5,16.5,3.5]}],
  food: [{d:'M5 19C5 11 10 6 19 5c0 9-5 14-14 14z'}, {d:'M5 19l6.5-6.5'}],
  recipe: [{d:'M5 3v5a3 3 0 0 0 6 0V3'}, {d:'M8 11v10'}, {d:'M16.5 21V3c2.2 1.3 3.5 4 3.5 7.5S18.7 15 16.5 15'}],
  search: [{c:[10.75,10.75,6.25]}, {d:'M15.4 15.4l4.35 4.35'}, {d:'M8.1 9.4a2.9 2.9 0 0 1 2.3-2.2'}],
  chevron: [{d:'M9.5 6l6 6-6 6'}],
  chevronDown: [{d:'M6 9.5l6 6 6-6'}],
  moreHorizontal: [{c:[5,12,1]}, {c:[12,12,1]}, {c:[19,12,1]}],
  back: [{d:'M19 12H5.5'}, {d:'M11.5 6L5.5 12l6 6'}],
  close: [{d:'M6 6l12 12M18 6L6 18'}],
  edit: [{d:'M4 20h4L19.2 8.8a2.2 2.2 0 0 0-3.1-3.1L4.9 16.9 4 20z'}, {d:'M14 6.5l3.5 3.5'}],
  trash: [{d:'M4 7h16M9.5 7V4.5h5V7'}, {d:'M6.5 7l1 12.5h9l1-12.5'}, {d:'M10 11v5M14 11v5'}],
  leaf: [{d:'M5 19C5 11 10 6 19 5c0 9-5 14-14 14z'}, {d:'M5 19l6.5-6.5'}],
  camera: [{d:'M3.5 9.25A2.25 2.25 0 0 1 5.75 7h1.9l1.3-1.9a1.5 1.5 0 0 1 1.25-.65h3.6a1.5 1.5 0 0 1 1.25.65L16.35 7h1.9a2.25 2.25 0 0 1 2.25 2.25v8.5A2.25 2.25 0 0 1 18.25 20H5.75A2.25 2.25 0 0 1 3.5 17.75z'}, {c:[12,13.2,3.4]}, {c:[17.3,10,0.35]}],
  photo: [{r:[3.5,4.5,17,15,2.5]}, {c:[8.5,9.5,1.5]}, {d:'M20.5 15.5l-4.5-4.5L7 19.5'}],
  receipt: [{d:'M6 3.25h12v17.5l-2.4-1.6-2.4 1.6-2.4-1.6-2.4 1.6L6 19.15z'}, {d:'M9.25 8h5.5M9.25 11.5h5.5M9.25 15h3'}],
  manual: [{d:'M12 4.5H5.5a1.5 1.5 0 0 0-1.5 1.5v12.5A1.5 1.5 0 0 0 5.5 20H18a1.5 1.5 0 0 0 1.5-1.5V12.5'}, {d:'M17 3.5l3.5 3.5-8.5 8.5H8.5V12z'}],
  clock: [{c:[12,12,8.5]}, {d:'M12 7.5V12l3 2'}],
  freezer: [{d:'M12 3.25v17.5M4.4 7.6l15.2 8.8M4.4 16.4l15.2-8.8'}, {d:'M9.8 4.7 12 6.5l2.2-1.8M9.8 19.3 12 17.5l2.2 1.8'}],
  pantry: [{r:[7.75,3.25,8.5,3.25,1.2]}, {d:'M7 6.5h10a1.75 1.75 0 0 1 1.75 1.75v10.5a2 2 0 0 1-2 2h-9.5a2 2 0 0 1-2-2V8.25A1.75 1.75 0 0 1 7 6.5z'}, {r:[8.75,11.25,6.5,4.25,1]}],
  chat: [{d:'M4 5.5h16v11H9.5L5 20v-3.5H4z'}],
  assistant: [{r:[4,6,16,13,3]}, {d:'M12 3v3M8 12h.01M16 12h.01M8.5 16h7'}, {c:[12,3,1]}],
  packageAdd: [{d:'M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9'}, {d:'M16.5 13v5M14 15.5h5'}],
  mealPlan: [{r:[3.5,4.5,17,16,2.5]}, {d:'M3.5 9.5h17M8 3v3M16 3v3M7.5 14h3M13.5 14h3M7.5 17h3'}],
  appliance: [{r:[5,3,14,18,2.5]}, {d:'M5 10h14M9 6v1.5M9 13v2'}, {d:'M15.5 14.5c1.6-1.6 3.4-1.6 5 0M17 16c.7-.7 1.3-.7 2 0'}],
  calendar: [{r:[3.5,5,17,15.5,2.5]}, {d:'M3.5 10h17M8 3v4M16 3v4'}],
  shopping: [{d:'M3.5 10h17'}, {d:'M4.6 10l1.3 8.2a2.5 2.5 0 0 0 2.47 2.1h7.26a2.5 2.5 0 0 0 2.47-2.1l1.3-8.2'}, {d:'M8.2 10a3.8 3.8 0 0 1 7.6 0'}, {d:'M9.8 13.6v3.2M14.2 13.6v3.2'}],
  bell: [{d:'M12 3.6a5.6 5.6 0 0 0-5.6 5.6v3.6c0 .9-.3 1.8-.9 2.5l-.75.9h14.5l-.75-.9a3.9 3.9 0 0 1-.9-2.5V9.2A5.6 5.6 0 0 0 12 3.6z'}, {d:'M10.1 19.4a2 2 0 0 0 3.8 0'}],
  community: [{c:[9,8,3.5]}, {d:'M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6'}, {d:'M16 4.7a3.5 3.5 0 0 1 0 6.6'}, {d:'M18 14.3c1.8.9 3 2.9 3 5.7'}],
  profile: [{c:[12,12,8.5]}, {c:[12,10,3]}, {d:'M6.2 18.2c1.4-2.4 3.5-3.4 5.8-3.4s4.4 1 5.8 3.4'}],
  settings: [{d:'M4 7.5h8.25M17.75 7.5H20M4 16.5h2.25M11.75 16.5H20'}, {c:[15,7.5,2.4]}, {c:[9,16.5,2.4]}],
  sliders: [{d:'M4 7.5h8.25M17.75 7.5H20M4 16.5h2.25M11.75 16.5H20'}, {c:[15,7.5,2.4]}, {c:[9,16.5,2.4]}],
  contact: [{r:[3.5,5.5,17,13,2.5]}, {d:'M3.5 7.5l8.5 6 8.5-6'}],
  support: [{d:'M4 13v-1a8 8 0 0 1 16 0v1M4 13v4h3v-5H5a1 1 0 0 0-1 1zM20 13v4h-3v-5h2a1 1 0 0 1 1 1zM17 18c-1 2-2.8 3-5 3'}],
  info: [{c:[12,12,8.5]}, {d:'M12 11v5'}, {d:'M12 8h.01'}],
  bookOpen: [{d:'M12 6.4C10 5 7.3 4.6 4.25 5.1v13.2c3-.5 5.8-.1 7.75 1.3 1.95-1.4 4.75-1.8 7.75-1.3V5.1C16.7 4.6 14 5 12 6.4z'}, {d:'M12 6.4v13.2'}, {d:'M15.2 5.2v4.3l1.3-1 1.3 1V4.9'}],
  circleHelp: [{c:[12,12,8.5]}, {d:'M9.5 9a2.7 2.7 0 1 1 4.3 2.2c-1.1.8-1.8 1.3-1.8 2.8M12 17h.01'}],
  bug: [{d:'M8 9.5h8v8a4 4 0 0 1-8 0zM12 5v4.5M8 6.5l2 2M16 6.5l-2 2M8 12H5M19 12h-3M8 16H5M19 16h-3'}],
  lightbulb: [{d:'M8 14.5A6 6 0 1 1 16 14.5c-1.3 1-2 2.1-2 3.5h-4c0-1.4-.7-2.5-2-3.5zM10 21h4M10 18h4'}],
  logout: [{d:'M10 5H5v14h5M14 8l4 4-4 4M8 12h10'}],
  idCard: [{r:[3,5,18,14,2]}, {c:[8,10,2]}, {d:'M5.5 16c.6-2 1.6-3 2.5-3s1.9 1 2.5 3M13 9h5M13 13h5'}],
  phone: [{d:'M7 3l3 5-2 2c1.4 2.9 3.3 4.8 6 6l2-2 5 3c-1 3-3 4-5 4C9 20 4 15 3 8c0-2 1-4 4-5z'}],
  mail: [{r:[3,5,18,14,2]}, {d:'M3 7l9 6 9-6'}],
  lock: [{r:[5,10,14,11,2]}, {d:'M8 10V7a4 4 0 0 1 8 0v3M12 14v3'}],
  link: [{d:'M10 14l4-4M8.5 16.5l-1 1a3.5 3.5 0 0 1-5-5l3-3a3.5 3.5 0 0 1 5 0M15.5 7.5l1-1a3.5 3.5 0 0 1 5 5l-3 3a3.5 3.5 0 0 1-5 0'}],
  download: [{d:'M12 3v12M7 10l5 5 5-5M4 20h16'}],
  shield: [{d:'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z'}, {d:'M9 12l2 2 4-4'}],
  verified: [{c:[12,12,8]}, {d:'M8.5 12l2.2 2.2 4.8-5'}],
  list: [{d:'M9 6.5h11M9 12h11M9 17.5h11'}, {d:'M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01'}],
  rings: [{c:[12,12,8.5]}, {c:[12,12,4.5]}, {d:'M12 12h.01'}],
  nutrition: [{d:'M12 7.6c-2-1.5-6.6-.8-6.6 4.3 0 4 2.6 8.6 4.8 8.6.9 0 1.2-.5 1.8-.5s.9.5 1.8.5c2.2 0 4.8-4.6 4.8-8.6 0-5.1-4.6-5.8-6.6-4.3z'}, {d:'M12 7.6c0-1.5.4-2.7 1.2-3.6'}, {d:'M13.4 5.6c.8-1.5 2.4-2.2 4.1-1.9-.5 1.7-2 2.6-4.1 1.9z'}],
  flame: [{d:'M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.4 2.6-5.3 3.8-9.3 1.5 1.9 2.4 3.2 2.5 4.8.8-.8 1.1-1.9 1-2.9 2.6 1.9 5 4.5 5 7.4C17.8 18.4 15.9 21 12 21z'}],
  award: [{c:[12,9,5.5]}, {d:'M8.6 13.6L7.2 21l4.8-2.4 4.8 2.4-1.4-7.4'}],
  fileText: [{d:'M6 3h8l4 4v14H6zM14 3v5h5M9 12h6M9 16h6'}],
  images: [{r:[3,5,15,14,2]}, {d:'M7 5V3h14v14h-3M3 16l4-4 3 3 2-2 6 6'}, {c:[13.5,9.5,1.5]}],
  users: [{c:[9,9,3]}, {d:'M3.5 20c0-3.5 2.3-6 5.5-6s5.5 2.5 5.5 6M16 6a3 3 0 0 1 0 6M16.5 14c2.5.4 4 2.4 4 5'}],
  smartphone: [{r:[6.5,2.5,11,19,2]}, {d:'M10 5h4M11 18.5h2'}],
  layers: [{d:'M12 3l9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5'}],
  heart: [{d:'M12 20s-8-4.7-8-10a4.3 4.3 0 0 1 8-2.2A4.3 4.3 0 0 1 20 10c0 5.3-8 10-8 10z'}],
  external: [{d:'M14 4h6v6M20 4l-9 9M18 13v6H5V6h6'}],
  linkedin: [{r:[3,3,18,18,3]}, {d:'M8 11v5M8 8h.01M12 16v-3c0-1.7 1.3-3 3-3s1.5.5 1.5.5M16.5 11.5V16'}],
  github: [{d:'M12 3a9 9 0 0 0-2.8 17.5c.5.1.6-.2.6-.4v-1.5c-2.6.6-3.1-1.3-3.1-1.3-.4-1.1-1-1.4-1-1.4-.8-.6.1-.6.1-.6 1 .1 1.4 1 1.4 1 .8 1.4 2.2 1 2.7.8.1-.6.3-1 .6-1.2-2-.2-4.2-1-4.2-4.6 0-1 .4-1.9 1-2.5-.1-.3-.4-1.3.1-2.6 0 0 .8-.3 2.6 1a9 9 0 0 1 4.8 0c1.8-1.3 2.6-1 2.6-1 .5 1.3.2 2.3.1 2.6.6.7 1 1.5 1 2.5 0 3.6-2.2 4.4-4.2 4.6.3.3.6.9.6 1.8v2.7c0 .3.1.5.6.4A9 9 0 0 0 12 3z'}],
  usersRound: [{c:[9,8,3.5]}, {d:'M2 20.4C2 16.8 5.1 14 9 14s7 2.8 7 6.4'}, {d:'M16 4.5a3.5 3.5 0 0 1 0 7'}, {d:'M19 14.5c2.3.6 3.5 2.6 3.5 5.4'}],
  water: [{d:'M12 3.6c-.3 0-.5.1-.7.3C8.7 7 6 10.1 6 13.7a6 6 0 0 0 12 0c0-3.6-2.7-6.7-5.3-9.8a.9.9 0 0 0-.7-.3z'}, {d:'M9.4 14.2a2.7 2.7 0 0 0 2.2 2.5'}],
  fridge: [{r:[5.5,2.75,13,18.5,3]}, {d:'M5.5 9.75h13M8.75 5.75v1.75M8.75 12.5v3'}, {c:[15.4,6,0.4]}],
  counter: [{d:'M3.5 12.25h17a8.5 8.5 0 0 1-17 0z'}, {d:'M8.75 12.25a3.25 3.25 0 0 1 6.5 0'}, {d:'M12.4 9.1c.4-1.6 1.6-2.7 3.3-2.9'}],
  keyboard: [{r:[2.5,5.75,19,12.5,2.25]}, {d:'M6.5 9.75h.01M9.8 9.75h.01M13.2 9.75h.01M16.5 9.75h.01M7.5 14h9'}],
  retry: [{d:'M19.6 12a7.6 7.6 0 1 1-2.25-5.4'}, {d:'M19.6 4.6v4.1h-4.1'}],
  frame: [{d:'M3.75 8V6A2.25 2.25 0 0 1 6 3.75h2M16 3.75h2A2.25 2.25 0 0 1 20.25 6v2M20.25 16v2A2.25 2.25 0 0 1 18 20.25h-2M8 20.25H6A2.25 2.25 0 0 1 3.75 18v-2'}],
  sun: [{c:[12,12,3.75]}, {d:'M12 3v1.75M12 19.25V21M3 12h1.75M19.25 12H21M5.6 5.6l1.25 1.25M17.15 17.15l1.25 1.25M5.6 18.4l1.25-1.25M17.15 6.85l1.25-1.25'}],
  moon: [{d:'M19.5 14.6A7.75 7.75 0 0 1 9.4 4.5a7.75 7.75 0 1 0 10.1 10.1z'}],
  auto: [{c:[12,12,8.25]}, {d:'M12 3.75v16.5'}],
  clipboard: [{r:[8.75,3.5,6.5,3.25,1.2]}, {d:'M15.25 5.25h1.5a2 2 0 0 1 2 2V18.5a2 2 0 0 1-2 2h-9.5a2 2 0 0 1-2-2V7.25a2 2 0 0 1 2-2h1.5'}],
  dotsVertical: [{d:'M12 5.75v.01M12 12v.01M12 18.25v.01'}],
  stop: [{r:[7,7,10,10,2]}],
  household: [{c:[9,8,3.25]}, {d:'M3 19.75c0-3.4 2.7-5.75 6-5.75s6 2.35 6 5.75'}, {d:'M15.75 4.9a3.25 3.25 0 0 1 0 6.2'}, {d:'M18.25 14.3c1.75.8 2.75 2.7 2.75 5.45'}],
  widget: [{r:[4,4,7,7,2]}, {r:[13,4,7,16,2]}, {r:[4,13,7,7,2]}],
} satisfies Record<string, Shape[]>;

export type IconName = keyof typeof glyphs;

/** Solid navigation variants; details marked x are drawn in the surface colour. */
const filledGlyphs: Partial<Record<IconName, Shape[]>> = {
  home: [{d:'M4.25 10.35 10.9 4.6a1.7 1.7 0 0 1 2.2 0l6.65 5.75v8.25a2.15 2.15 0 0 1-2.15 2.15H15V16a1.5 1.5 0 0 0-1.5-1.5h-3A1.5 1.5 0 0 0 9 16v4.75H6.4a2.15 2.15 0 0 1-2.15-2.15z',f:true}],
  kitchen: [{r:[5.5,2.75,13,18.5,3],f:true}, {d:'M5.5 9.75h13M8.75 5.75v1.75M8.75 12.5v3',x:true}, {c:[15.4,6,0.4],x:true}],
  nutrition: [{d:'M12 7.6c-2-1.5-6.6-.8-6.6 4.3 0 4 2.6 8.6 4.8 8.6.9 0 1.2-.5 1.8-.5s.9.5 1.8.5c2.2 0 4.8-4.6 4.8-8.6 0-5.1-4.6-5.8-6.6-4.3z',f:true}, {d:'M12 7.6c0-1.5.4-2.7 1.2-3.6'}, {d:'M13.4 5.6c.8-1.5 2.4-2.2 4.1-1.9-.5 1.7-2 2.6-4.1 1.9z',f:true}, {d:'M8.5 11.6c.2-1.3 1-2.1 2.1-2.3',x:true}],
  more: [{r:[4,4,7,7,2],f:true}, {r:[13,4,7,7,2],f:true}, {r:[4,13,7,7,2],f:true}, {c:[16.5,16.5,3.5],f:true}],
  shopping: [{d:'M3.5 10h17'}, {d:'M4.6 10l1.3 8.2a2.5 2.5 0 0 0 2.47 2.1h7.26a2.5 2.5 0 0 0 2.47-2.1l1.3-8.2z',f:true}, {d:'M8.2 10a3.8 3.8 0 0 1 7.6 0'}, {d:'M9.8 13.6v3.2M14.2 13.6v3.2',x:true}],
  bookOpen: [{d:'M12 6.4C10 5 7.3 4.6 4.25 5.1v13.2c3-.5 5.8-.1 7.75 1.3 1.95-1.4 4.75-1.8 7.75-1.3V5.1C16.7 4.6 14 5 12 6.4z',f:true}, {d:'M12 6.4v13.2',x:true}, {d:'M15.2 5.2v4.3l1.3-1 1.3 1V4.9',x:true}],
};

/** Icons that point somewhere and therefore mirror under right-to-left layouts. */
const directional = new Set<IconName>(['back', 'chevron', 'retry']);

/**
 * REMI SIGNATURE icon. `variant="filled"` uses the solid navigation silhouette where one exists;
 * `cutout` is the surface colour used for knocked-out details (defaults to the theme background).
 */
export function Icon({ name, size = iconRoles.action, color, rtl, strokeWidth = iconRoles.stroke, variant = 'outline', cutout }: { name: IconName; size?: number; color?: string; rtl?: boolean; strokeWidth?: number; variant?: 'outline' | 'filled'; cutout?: string }) {
  const { colors } = useRemyTheme();
  const tint = color ?? colors.primary;
  const hole = cutout ?? colors.background;
  const { language } = useLanguage();
  const mirror = directional.has(name) && (rtl ?? language === 'ar');
  const shapes = ((variant === 'filled' && filledGlyphs[name]) || glyphs[name]) as Shape[];
  return <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    style={{ width: size, height: size, ...(mirror ? { transform: [{ scaleX: -1 }] } : {}) }}>
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {shapes.map((shape, index) => {
        const paint = { fill: shape.f && !shape.x ? tint : 'none', stroke: shape.x ? hole : shape.f ? 'none' : tint, strokeWidth: shape.w ?? strokeWidth, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
        return 'd' in shape ? <Path key={index} d={shape.d} {...paint} />
          : 'c' in shape ? <Circle key={index} cx={shape.c[0]} cy={shape.c[1]} r={shape.c[2]} {...paint} />
            : <Rect key={index} x={shape.r[0]} y={shape.r[1]} width={shape.r[2]} height={shape.r[3]} rx={shape.r[4]} {...paint} />;
      })}
    </Svg>
  </View>;
}
