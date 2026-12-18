import {storyDefaults} from './storyContent';
export const seedProducts = [
  ['dead-sea-mud', 'طين البحر الميت', 'Dead Sea mud', 'mineral', '#77756b'],
  ['donkey-milk', 'حليب الأتان', 'Donkey milk', 'milk', '#ded4bc'],
  ['cinnamon', 'قرفة', 'Cinnamon', 'spice', '#a36c44'],
  ['date', 'تمر', 'Date', 'fruit', '#946a4e'],
  ['goat-milk', 'حليب الماعز', 'Goat milk', 'milk', '#e4dbc7'],
  ['saffron', 'زعفران', 'Saffron', 'spice', '#bc9649'],
  ['tea-tree', 'زيت شجرة الشاي', 'Tea tree oil', 'herbal', '#8b9b71'],
  ['black-seed', 'حبة البركة', 'Black seed', 'herbal', '#63644e'],
  ['aloe-vera', 'ألوفيرا', 'Aloe vera', 'herbal', '#a6b494'],
  ['avocado', 'أفوكادو', 'Avocado', 'herbal', '#8e9d64'],
  ['pomegranate', 'رمان', 'Pomegranate', 'fruit', '#a75954'],
  ['sage', 'مرمية', 'Sage', 'herbal', '#a2ad95'],
  ['honey', 'عسل', 'Honey', 'spice', '#c4a269'],
  ['lavender', 'لافندر', 'Lavender', 'floral', '#a5a0b9'],
  ['thyme', 'زعتر', 'Thyme', 'herbal', '#7f8c64'],
  ['lemon', 'ليمون', 'Lemon', 'citrus', '#c6bb76'],
  ['mint', 'نعنع', 'Mint', 'herbal', '#8d9e73'],
  ['fig', 'تين', 'Fig', 'fruit', '#aa7d5e'],
  ['olive-oil', 'زيت زيتون', 'Olive oil', 'classic', '#879064'],
].map(([id, ar, en, family, color], index) => ({id, ar, en, family, color, active: true, featured: ['olive-oil','lavender','fig','mint'].includes(id), description: '', order: index}));
export type Product = typeof seedProducts[number] & {imageUrl?:string;imageKind?:'official'|'concept';translations?:Record<string,{name?:string;description?:string}>};
export const photos: Record<string, number> = {
  fig: require('../assets/products/fig.jpeg'), lemon: require('../assets/products/lemon.jpeg'),
  lavender: require('../assets/products/lavender.jpeg'), mint: require('../assets/products/mint.jpeg'),
  'olive-oil': require('../assets/products/olive-oil.jpeg'), 'dead-sea-mud': require('../assets/products/dead-sea-mud.jpeg'),
  pomegranate: require('../assets/products/pomegranate.jpeg'), herbs: require('../assets/products/herbs.jpeg'),
  rose: require('../assets/products/rose.jpeg'),
};
export const initialSettings = {
  ...storyDefaults,
  titleAr: 'حكاية من نابلس.\nوصابونة تشبهك.', titleEn: 'Rooted in Nablus.\nMade personal.',
  bodyAr: 'من غصن الزيتون إلى راحة يديك. اكتشف الحكاية، جرّب الحرفة، وابتكر صابونتك الخاصة.',
  bodyEn: 'From the olive branch to the palm of your hand. Discover the story, explore the craft, and create a bar of your own.',
  pointsPerDesign: 60, pointsPerReview: 15, rewardCost: 120, rewardLabel: 'NABLUS10', rewardsEnabled: true, assistantEnabled: true,
  storyAr: 'زيت الزيتون في قلب الحكاية. تأخذك هذه التجربة في رحلة افتراضية عبر الاختيار والخلط والصب والتقطيع والتجفيف والتغليف، لتقترب من حرفة ارتبطت بمدينة نابلس.',
  storyEn: 'Olive oil is at the heart of this story. This virtual experience takes you through choosing, blending, molding, cutting, curing and wrapping, bringing you closer to a craft connected with Nablus.',
};
export type Settings = typeof initialSettings & {publicSiteUrl?:string;contentTranslations?:Record<string,Record<string,string>>};
export type Design = { id: string; ingredients: string[]; color: string; shape: string; wrap: string; stamp: string; createdAt: string; campaign?: string; gift?: {title:string;message:string;palette:string[]}; craft?: import('./soapSimulation').CraftDetails };
export type Review = { id: string; productId: string; rating: number; text: string; reviewed: boolean; createdAt: string };
export type Event = { country?:string; id: string; type: string; productId?: string; campaign?: string; ingredients?: string[]; stage?: number; language?: string; createdAt: string; gameId?:string;varietyId?:string;varietyIds?:string[];durationMs?:number;packagingStyle?:string;color?:string;pattern?:string;labelStyle?:string;ribbonStyle?:string;stampStyle?:string;skillPoints?:number;points?:number };
export type Campaign = { id: string; name: string; productId: string; active: boolean };
export type RewardSummary={balance:number;accounts:number;accountsWithPoints:number;redemptions:number;openingBalance:number;earnedTracked:number;spentTracked:number;sources:{source:string;entries:number;points:number}[];trackingStartedAt:number|null;scope:string};
export type StudioState = {rewardSummary?:RewardSummary; products: Product[]; settings: Settings; designs: Design[]; reviews: Review[]; events: Event[]; campaigns: Campaign[]; points: number; redeemed: boolean; consent: boolean };
export const initialState: StudioState = {products: seedProducts, settings: initialSettings, designs: [], reviews: [], events: [], campaigns: [{id: 'factory', name: 'Factory collection', productId: 'fig', active: true}], points: 0, redeemed: false, consent: false};
