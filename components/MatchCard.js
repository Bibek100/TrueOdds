import React from 'react';
import { Box, Typography } from '@mui/material';
import { C } from '../brand';
import { darkLogo } from '../utils/logos';
import { fairProbs, formatLine, formatPrice, impliedProb, payout, priceFor } from '../utils/odds';

const STAKES = [10, 25, 50, 100];
const FORM = { W: '#2f9e62', L: '#c94b4b', D: '#6b7c93' };
const money = (n) => `${n < 0 ? '−' : ''}$${Math.abs(n).toFixed(2)}`;

export function kickoff(iso) {
  const d = new Date(iso);
  const day = (offset) => { const t = new Date(); t.setDate(t.getDate() + offset); return t.toDateString(); };
  const name = d.toDateString() === day(0) ? 'Today' : d.toDateString() === day(1) ? 'Tomorrow' : d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  return `${name}, ${d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}`;
}

// The possible results of a match with their prices and win chances, or null without a full set of prices.
export function outcomesOf(game) {
  const ml = game.odds?.moneyline;
  if (!ml || ml.home === null || ml.away === null || (game.sport === 'soccer' && ml.draw === null)) return null;
  // American football is written away team first, soccer home team first.
  const list = game.sport === 'soccer'
    ? [[game.home, ml.home], [null, ml.draw], [game.away, ml.away]]
    : [[game.away, ml.away], [game.home, ml.home]];
  const chances = fairProbs(list.map(([, price]) => price));
  if (chances.some((p) => p === null)) return null;
  const best = Math.max(...chances);
  return list.map(([team, price], i) => ({ team, price, p: chances[i], best: chances[i] === best, label: team ? team.abbr || team.shortName : 'Draw', name: team ? team.shortName : 'the draw' }));
}

function Team({ team, showScore, onOpen }) {
  return (
    <Box component="button" type="button" onClick={onOpen} title={`Open ${team.name}`} sx={{ display: 'flex', alignItems: 'center', gap: 1.25, width: 'calc(100% + 12px)', p: 0.75, mx: -0.75, border: 0, borderRadius: 2, background: 'none', color: C.text, font: 'inherit', textAlign: 'left', cursor: 'pointer', '&:hover, &:focus-visible': { backgroundColor: 'rgba(124,192,242,0.1)', outline: 'none' } }}>
      {team.logo ? <Box component="img" {...darkLogo(team.logo)} alt="" loading="lazy" sx={{ width: 34, height: 34, objectFit: 'contain', flexShrink: 0 }} /> : <Box sx={{ width: 34 }} />}
      <Typography noWrap sx={{ flex: 1, minWidth: 0, fontWeight: 700, fontSize: '1rem' }}>{team.shortName || team.name}</Typography>
      {showScore ? (
        <Typography sx={{ fontWeight: 800, fontSize: '1.3rem', fontVariantNumeric: 'tabular-nums' }}>{team.score ?? '-'}</Typography>
      ) : team.form ? (
        <Box sx={{ display: 'flex', gap: '3px' }} role="img" aria-label={`Last five: ${team.form.split('').slice(-5).join(', ')}`}>
          {team.form.split('').slice(-5).map((r, i) => <Box key={i} sx={{ width: 17, height: 17, borderRadius: '4px', backgroundColor: FORM[r] || '#6b7c93', color: '#fff', fontSize: 10, fontWeight: 800, display: 'grid', placeItems: 'center' }}>{r}</Box>)}
        </Box>
      ) : team.record ? <Typography sx={{ color: C.muted, fontSize: '0.82rem', fontVariantNumeric: 'tabular-nums' }}>{team.record}</Typography> : null}
    </Box>
  );
}

// What one price means in money: the return, the fair price, and the bookmaker's cut.
function PriceCheck({ pick, stake, onStake }) {
  const back = payout(pick.price, stake);
  const average = pick.p * back - stake;
  const rows = [
    [`Return if ${pick.team ? `${pick.name} win` : 'it is a draw'}, bet included`, money(back)],
    ['Win chance the price needs to break even', `${(impliedProb(pick.price) * 100).toFixed(1)}%`],
    ['Win chance without the bookmaker margin', `${(pick.p * 100).toFixed(1)}%`],
    ['Fair price for that chance', formatPrice(priceFor(pick.p))],
    [`Average result of a $${stake} bet`, money(average)],
  ];
  return (
    <Box sx={{ mt: 1.5, p: 1.75, borderRadius: 2, backgroundColor: 'rgba(7,11,20,0.55)', border: `1px solid ${C.line}` }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 1.25 }}>
        <Typography sx={{ color: C.muted, fontSize: '0.8rem', mr: 'auto' }}>Bet size</Typography>
        {STAKES.map((s) => (
          <Box key={s} component="button" type="button" aria-pressed={s === stake} onClick={() => onStake(s)} sx={{ px: 1, py: 0.5, minWidth: 40, borderRadius: 1.5, border: `1px solid ${s === stake ? C.sky : C.line}`, backgroundColor: s === stake ? 'rgba(74,155,220,0.25)' : 'transparent', color: C.text, font: 'inherit', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}>${s}</Box>
        ))}
      </Box>
      {rows.map(([label, value], i) => (
        <Box key={label} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 2, py: 0.5 }}>
          <Typography sx={{ color: C.muted, fontSize: '0.82rem', lineHeight: 1.35 }}>{label}</Typography>
          <Typography sx={{ fontWeight: 800, fontSize: i === 0 ? '1.1rem' : '0.9rem', color: C.text, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{value}</Typography>
        </Box>
      ))}
    </Box>
  );
}

// One match: teams, win chances as buttons, and a money check for the chosen result.
export default function MatchCard({ game, leagueName, leagueLogo, onOpenTeam, stake, onStake }) {
  const [chosen, setChosen] = React.useState(null);
  const outcomes = outcomesOf(game);
  const { state, label } = game.status;
  const order = game.sport === 'soccer' ? [game.home, game.away] : [game.away, game.home];
  const extras = [
    game.sport !== 'soccer' && game.odds?.spread.home !== null && game.odds?.spread.home !== undefined && `Spread ${game.home.abbr} ${formatLine(game.odds.spread.home)}`,
    game.odds?.total.line !== null && game.odds?.total.line !== undefined && `${game.sport === 'soccer' ? 'Total goals' : 'Total points'} ${game.odds.total.line}`,
  ].filter(Boolean);

  return (
    <Box component="article" aria-label={`${order[0].name} against ${order[1].name}`} sx={{ display: 'flex', flexDirection: 'column', p: 2.25, borderRadius: 3, color: C.text, background: `linear-gradient(180deg, ${C.raised} 0%, ${C.surface} 100%)`, border: `1px solid ${C.line}`, transition: 'border-color 0.15s ease', '&:hover': { borderColor: C.lineStrong } }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.25, minHeight: 20 }}>
        {leagueLogo && <Box component="img" src={leagueLogo} alt="" sx={{ width: 18, height: 18, objectFit: 'contain' }} />}
        {leagueName && <Typography noWrap sx={{ color: C.muted, fontSize: '0.78rem', fontWeight: 600 }}>{leagueName}</Typography>}
        <Typography sx={{ ml: leagueName ? 'auto' : 0, color: state === 'in' ? '#ff8a80' : C.text, fontSize: '0.78rem', fontWeight: 700, whiteSpace: 'nowrap' }}>{state === 'pre' ? kickoff(game.date) : state === 'in' ? `Live · ${label}` : `${kickoff(game.date).split(',').slice(0, -1).join(',')} · ${label}`}</Typography>
      </Box>

      {order.map((t) => <Team key={t.id} team={t} showScore={state !== 'pre'} onOpen={() => onOpenTeam(game.leagueKey, t.id)} />)}

      {outcomes ? (
        <Box sx={{ mt: 1.5 }}>
          {state !== 'pre' && <Typography sx={{ color: C.muted, fontSize: '0.78rem', mb: 0.75 }}>Chances before kick-off</Typography>}
          <Box sx={{ display: 'flex', gap: '2px', height: 6, mb: 1.25 }} aria-hidden="true">
            {outcomes.map((o, i) => <Box key={o.label} sx={{ width: `${o.p * 100}%`, backgroundColor: o.best ? C.sky : o.team ? '#3d5a80' : '#2b3a52', borderRadius: i === 0 ? '3px 0 0 3px' : i === outcomes.length - 1 ? '0 3px 3px 0' : 0 }} />)}
          </Box>
          <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${outcomes.length}, 1fr)`, gap: 1 }}>
            {outcomes.map((o, i) => {
              const on = chosen === i;
              return (
                <Box key={o.label} component={state === 'pre' ? 'button' : 'div'} type={state === 'pre' ? 'button' : undefined} aria-pressed={state === 'pre' ? on : undefined} aria-label={`${o.team ? o.team.name : 'Draw'}, ${(o.p * 100).toFixed(0)}% chance, price ${formatPrice(o.price)}${state === 'pre' ? '. Show what a bet returns' : ' before kick-off'}`} onClick={state === 'pre' ? () => setChosen(on ? null : i) : undefined} sx={{ py: 1, px: 0.5, borderRadius: 2, border: `1.5px solid ${on ? C.skyLight : o.best ? 'rgba(74,155,220,0.6)' : C.line}`, backgroundColor: on ? 'rgba(74,155,220,0.32)' : o.best ? 'rgba(74,155,220,0.14)' : 'rgba(255,255,255,0.03)', color: C.text, font: 'inherit', textAlign: 'center', ...(state === 'pre' && { cursor: 'pointer', transition: 'background-color 0.15s ease', '&:hover, &:focus-visible': { backgroundColor: 'rgba(74,155,220,0.26)', outline: 'none' } }) }}>
                  <Typography sx={{ color: C.muted, fontSize: '0.75rem', fontWeight: 700 }}>{o.label}</Typography>
                  <Typography sx={{ fontWeight: 800, fontSize: '1.35rem', lineHeight: 1.15, letterSpacing: '-0.02em', color: o.best ? C.skyLight : C.text, fontVariantNumeric: 'tabular-nums' }}>{(o.p * 100).toFixed(0)}%</Typography>
                  <Typography sx={{ fontSize: '0.8rem', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{formatPrice(o.price)}</Typography>
                </Box>
              );
            })}
          </Box>
          {state === 'pre' && chosen !== null && <PriceCheck pick={outcomes[chosen]} stake={stake} onStake={onStake} />}
        </Box>
      ) : state === 'pre' ? <Typography sx={{ mt: 1.5, color: C.muted, fontSize: '0.82rem' }}>Prices are not out yet.</Typography> : null}

      {extras.length > 0 && <Typography sx={{ mt: 'auto', pt: 1.5, color: C.muted, fontSize: '0.78rem', fontVariantNumeric: 'tabular-nums' }}>{extras.join('  ·  ')}</Typography>}
    </Box>
  );
}
