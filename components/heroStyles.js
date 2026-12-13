import { C } from '../brand';

// Type and buttons shared by the home page panels.
export const title = { color: C.text, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.06, fontSize: { xs: '2rem', md: '3.1rem' }, mb: 2, textWrap: 'balance' };
export const lead = { color: 'rgba(243,247,252,0.86)', maxWidth: 560, fontSize: { xs: '1rem', md: '1.12rem' }, lineHeight: 1.55, mb: 3.5, textWrap: 'pretty' };
export const primary = { backgroundColor: C.sky, color: '#06101c', fontWeight: 800, px: 3.25, py: 1.25, borderRadius: 2, boxShadow: 'none', '&:hover': { backgroundColor: '#6db3ea', boxShadow: 'none' } };
export const secondary = { color: C.text, borderColor: 'rgba(190,215,245,0.5)', backgroundColor: 'rgba(7,11,20,0.35)', fontWeight: 700, px: 3.25, py: 1.25, borderRadius: 2, '&:hover': { borderColor: C.text, backgroundColor: 'rgba(124,192,242,0.16)' } };
