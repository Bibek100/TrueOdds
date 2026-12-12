import React from 'react';
import {
  BackHand, BarChart, Block, Calculate, CalendarMonth, DirectionsRun, EmojiEvents, FlashOn, GpsFixed,
  Handshake, Home, Schedule, Shield, SportsFootball, SportsHandball, SportsSoccer, Star, TrendingUp,
  Whatshot, WorkspacePremium,
} from '@mui/icons-material';

// One place that decides which icon stands for which idea, so every screen
// uses the same icon set. Keys are the symbols the stat tables already use.
const ICONS = {
  '🎯': [GpsFixed], '🏃': [DirectionsRun], '🙌': [SportsHandball], '🏈': [SportsFootball], '⚽': [SportsSoccer],
  '🔥': [Whatshot], '📊': [BarChart], '📈': [TrendingUp], '🛡': [Shield], '🚫': [Block], '💥': [FlashOn],
  '✋': [BackHand], '🚧': [Block], '🏆': [EmojiEvents], '⭐': [Star], '🤝': [Handshake], '📅': [CalendarMonth],
  '🕒': [Schedule], '🧮': [Calculate], '🏠': [Home],
  '🥇': [WorkspacePremium, '#d4a017'], '🥈': [WorkspacePremium, '#8e9aa6'], '🥉': [WorkspacePremium, '#b0703c'],
};

export default function Ico({ e, size = '1.15em', sx }) {
  const entry = ICONS[String(e || '').replace(/️/g, '')];
  if (!entry) return null;
  const [Icon, color] = entry;
  return <Icon aria-hidden sx={{ fontSize: size, verticalAlign: '-0.2em', mr: 0.5, color: color || 'inherit', ...sx }} />;
}
