import React, { useEffect, useState } from 'react';
import Comparison from './Comparison';
import ResultStrip, { ResultHeading } from './ResultStrip';
import { darkLogo } from '../utils/logos';
import { C } from '../brand';
import Ico from './Ico';
import {
  Box, Card, CardContent, Chip, CircularProgress, Fade, Paper, Table, TableBody,
  TableCell, TableHead, TableRow, Typography, Alert,
} from '@mui/material';
import { getSoccerTeamSeason } from '../services/espn';
import { fairProbs, formatPrice } from '../utils/odds';

const glass = {
  borderRadius: 4,
  backgroundColor: C.surface,
  boxShadow: 'none',
  border: `1px solid ${C.line}`,
};
const RESULT_COLOR = { W: C.good, L: C.bad, D: C.muted };
const MEDALS = ['🥇', '🥈', '🥉'];
const fmtDate = (iso) => new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
const fmtDateTime = (iso) => new Date(iso).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

function ResultChip({ result, size = 28 }) {
  return <Chip label={result} sx={{ fontWeight: 800, fontSize: size < 24 ? '0.65rem' : undefined, backgroundColor: RESULT_COLOR[result] || C.muted, color: C.ink, width: size, height: size, '& .MuiChip-label': { px: 0 } }} />;
}

const sectionTitle = { fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: C.muted };
const section = { px: { xs: 2.5, md: 4 }, py: { xs: 3, md: 3.5 }, borderTop: `1px solid ${C.line}` };

function NextMatch({ match }) {
  const { home, away, odds, form, headToHead, stats, comparison = [] } = match;
  const sideOf = (t) => ({ logo: t.logo, abbreviation: t.shortName });
  const full = comparison.some((g) => g.name !== 'Season so far');
  const ml = odds?.moneyline;
  const probs = ml && ml.home !== null && ml.away !== null && ml.draw !== null ? fairProbs([ml.home, ml.draw, ml.away]) : null;
  const sides = [
    { label: home.shortName || home.name, p: probs?.[0], price: ml?.home, align: 'left' },
    { label: 'Draw', p: probs?.[1], price: ml?.draw, align: 'center' },
    { label: away.shortName || away.name, p: probs?.[2], price: ml?.away, align: 'right' },
  ];
  const best = probs ? Math.max(...probs) : null;
  const when = new Date(match.date);

  return (
    <Card elevation={0} sx={{ borderRadius: 3, color: C.text, backgroundColor: C.surface, backgroundImage: 'none', border: `1px solid ${C.line}`, boxShadow: '0 12px 40px rgba(0,0,0,0.28)', overflow: 'hidden', mb: 4 }}>
      {/* Scoreboard: the two teams either side of the kick-off time. */}
      <Box sx={{ background: 'linear-gradient(180deg, #0f1c30 0%, #162a45 100%)', color: 'white', px: { xs: 2, md: 4 }, py: { xs: 3, md: 4 } }}>
        <Typography sx={{ textAlign: 'center', color: '#7cc0f2', fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', fontSize: '0.72rem', mb: { xs: 2, md: 2.5 } }}>Next match</Typography>
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', columnGap: { xs: 1.5, md: 4 } }}>
          {[home, away].map((t, i) => (
            <Box key={t.id} sx={{ gridColumn: i === 0 ? 1 : 3, gridRow: 1, display: 'flex', flexDirection: { xs: 'column', md: i === 0 ? 'row-reverse' : 'row' }, alignItems: 'center', justifyContent: { md: 'flex-start' }, gap: { xs: 1, md: 2.5 }, textAlign: { xs: 'center', md: i === 0 ? 'right' : 'left' }, minWidth: 0 }}>
              {t.logo && <Box component="img" {...darkLogo(t.logo)} alt="" sx={{ width: { xs: 56, md: 76 }, height: { xs: 56, md: 76 }, objectFit: 'contain', flexShrink: 0 }} />}
              <Box sx={{ minWidth: 0 }}>
                <Typography sx={{ fontWeight: 800, fontSize: { xs: '1.05rem', md: '1.6rem' }, lineHeight: 1.15, letterSpacing: '-0.01em' }}>{t.name}</Typography>
                <Typography sx={{ color: 'rgba(255,255,255,0.7)', fontSize: { xs: '0.78rem', md: '0.9rem' }, mt: 0.25 }}>{[i === 0 ? 'Home' : 'Away', t.record].filter(Boolean).join(' · ')}</Typography>
              </Box>
            </Box>
          ))}
          <Box sx={{ gridColumn: 2, gridRow: 1, textAlign: 'center', px: { xs: 0.5, md: 2 } }}>
            <Typography sx={{ fontWeight: 800, fontSize: { xs: '1.3rem', md: '2rem' }, lineHeight: 1.1, fontVariantNumeric: 'tabular-nums' }}>{when.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</Typography>
            <Typography sx={{ color: 'rgba(255,255,255,0.8)', fontSize: { xs: '0.78rem', md: '0.92rem' }, fontWeight: 600 }}>{when.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</Typography>
          </Box>
        </Box>
        {match.venue && <Typography sx={{ textAlign: 'center', color: 'rgba(255,255,255,0.6)', fontSize: '0.82rem', mt: { xs: 2, md: 2.5 } }}>{match.venue}</Typography>}
      </Box>

      <Box sx={{ ...section, borderTop: 0 }}>
        <Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1, mb: 2.5 }}>
          <Typography component="h3" sx={sectionTitle}>Win chance</Typography>
          {probs && <Typography sx={{ fontSize: '0.8rem', color: C.muted }}>{odds.provider ? `From ${odds.provider} prices, ` : 'From the prices, '}bookmaker margin removed</Typography>}
        </Box>
        {probs ? (
          <>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', mb: 1.5 }}>
              {sides.map((s) => (
                <Box key={s.label} sx={{ textAlign: s.align }}>
                  <Typography sx={{ fontWeight: 800, fontSize: { xs: '1.7rem', md: '2.4rem' }, lineHeight: 1.05, letterSpacing: '-0.02em', color: s.p === best ? C.good : C.text, fontVariantNumeric: 'tabular-nums' }}>{(s.p * 100).toFixed(1)}%</Typography>
                  <Typography sx={{ fontWeight: 600, fontSize: '0.9rem', color: C.text }}>{s.label}{s.p === best ? ' · favourite' : ''}</Typography>
                  <Typography sx={{ fontSize: '0.8rem', color: C.muted, fontVariantNumeric: 'tabular-nums' }}>Price {formatPrice(s.price)}</Typography>
                </Box>
              ))}
            </Box>
            <Box sx={{ display: 'flex', gap: '2px', height: 10 }} role="img" aria-label={sides.map((s) => `${s.label} ${(s.p * 100).toFixed(1)}%`).join(', ')}>
              {sides.map((s, i) => <Box key={s.label} sx={{ width: `${s.p * 100}%`, backgroundColor: s.p === best ? C.good : C.faint, borderRadius: i === 0 ? '5px 0 0 5px' : i === 2 ? '0 5px 5px 0' : 0 }} />)}
            </Box>
            {odds.total.line !== null && (
              <Typography sx={{ fontSize: '0.88rem', color: C.muted, mt: 2 }}>
                <Box component="span" sx={{ fontWeight: 700, color: C.text }}>Total goals {odds.total.line}:</Box> over {formatPrice(odds.total.overPrice)}, under {formatPrice(odds.total.underPrice)}
              </Typography>
            )}
          </>
        ) : (
          <Typography sx={{ color: C.muted }}>Odds are not posted for this match yet.</Typography>
        )}
      </Box>

      <Box sx={{ ...section, display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: { xs: 3, md: 6 } }}>
        {[['home', home], ['away', away]].map(([side, t]) => (
          <Box key={side}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
              <Typography component="h3" sx={sectionTitle}>{t.shortName} · last five</Typography>
              <Box sx={{ display: 'flex', gap: 0.5 }}>{[...form[side]].reverse().map((g) => <ResultChip key={g.id} result={g.result} size={20} />)}</Box>
            </Box>
            {[...form[side]].reverse().map((g) => (
              <Box key={g.id} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 0.9, borderBottom: `1px solid ${C.line}`, '&:last-of-type': { borderBottom: 0 } }}>
                <Typography sx={{ width: 50, fontSize: '0.78rem', color: C.muted }}>{fmtDate(g.date)}</Typography>
                <Typography sx={{ flex: 1, fontSize: '0.92rem', minWidth: 0 }} noWrap><Box component="span" sx={{ color: C.muted }}>{g.atVs}</Box> {g.opponentName || g.opponent}</Typography>
                <Typography sx={{ fontWeight: 700, fontSize: '0.92rem', fontVariantNumeric: 'tabular-nums' }}>{g.score}</Typography>
                <ResultChip result={g.result} size={22} />
              </Box>
            ))}
            {form[side].length === 0 && <Typography variant="body2" sx={{ color: C.muted }}>No recent matches listed.</Typography>}
          </Box>
        ))}
      </Box>

      {full ? (
        <Box sx={section}>
          {comparison.map((g) => <Comparison key={g.name} name={g.name} away={g.home} home={g.away} awayTeam={sideOf(home)} homeTeam={sideOf(away)} />)}
          <Typography sx={{ color: C.muted, fontSize: '0.8rem' }}>Green and the longer line mark the better team on each row. 1st, 2nd and so on is the team's place in this competition. Expected goals count how many goals a team's chances would normally bring.</Typography>
        </Box>
      ) : stats.length > 0 && (
        <Box sx={{ ...section, pb: 0 }}>
          <Comparison
            name="Season so far"
            away={stats.map((x) => ({ name: x.label, value: x.home, lowerIsBetter: /against|conceded/i.test(x.label) }))}
            home={stats.map((x) => ({ name: x.label, value: x.away }))}
            awayTeam={sideOf(home)}
            homeTeam={sideOf(away)}
          />
        </Box>
      )}

      {headToHead && headToHead.games.length > 0 && (
        <Box sx={section}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1, mb: 1.5 }}>
            <Typography component="h3" sx={sectionTitle}>Head to head</Typography>
            {headToHead.summary && <Typography sx={{ fontSize: '0.8rem', color: C.muted, fontWeight: 600 }}>{headToHead.summary}</Typography>}
          </Box>
          {headToHead.games.map((g) => (
            <Box key={g.id} sx={{ display: 'grid', gridTemplateColumns: { xs: '86px 1fr', md: '110px 1fr auto' }, alignItems: 'center', columnGap: 2, py: 0.9, borderBottom: `1px solid ${C.line}`, '&:last-of-type': { borderBottom: 0 } }}>
              <Typography sx={{ fontSize: '0.78rem', color: C.muted }}>{new Date(g.date).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</Typography>
              <Typography sx={{ fontSize: '0.92rem' }}>
                <Box component="span" sx={{ fontWeight: g.home.winner ? 800 : 400 }}>{g.home.name}</Box> <Box component="span" sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{g.home.score}–{g.away.score}</Box> <Box component="span" sx={{ fontWeight: g.away.winner ? 800 : 400 }}>{g.away.name}</Box>
              </Typography>
              <Typography sx={{ display: { xs: 'none', md: 'block' }, fontSize: '0.78rem', color: C.muted }}>{g.competition}</Typography>
            </Box>
          ))}
        </Box>
      )}
    </Card>
  );
}

function topScorers(matches) {
  const map = new Map();
  const get = (name) => {
    if (!map.has(name)) map.set(name, { name, goals: 0, assists: 0, breakdown: [] });
    return map.get(name);
  };
  matches.forEach((m) => {
    const per = new Map();
    m.goals.filter((g) => g.forTeam && !g.ownGoal).forEach((g) => {
      get(g.player).goals += 1;
      per.set(g.player, (per.get(g.player) || 0) + 1);
      if (g.assist) get(g.assist).assists += 1;
    });
    per.forEach((n, name) => get(name).breakdown.push(`M${m.number} ${m.home ? 'vs' : '@'} ${m.opponent}: ${n} ${n === 1 ? 'Goal' : 'Goals'}`));
  });
  return [...map.values()].filter((p) => p.goals > 0 || p.assists > 0).sort((a, b) => b.goals - a.goals || b.assists - a.assists);
}

export default function SoccerTeamView({ league, leagueName, team }) {
  const [state, setState] = useState({ loading: true, data: null, error: null });
  const [picked, setPicked] = useState(null); // the match shown in full; the latest one until another is picked

  useEffect(() => {
    let cancelled = false;
    setState({ loading: true, data: null, error: null });
    setPicked(null);
    getSoccerTeamSeason(league, team.id)
      .then((data) => !cancelled && setState({ loading: false, data, error: null }))
      .catch(() => !cancelled && setState({ loading: false, data: null, error: 'Failed to load this team.' }));
    return () => { cancelled = true; };
  }, [league, team.id]);

  if (state.loading) {
    return (
      <Paper sx={{ ...glass, p: 6, textAlign: 'center' }}>
        <CircularProgress size={60} thickness={4} sx={{ mb: 2 }} />
        <Typography variant="h6" sx={{ fontWeight: 600, color: 'text.secondary' }}>Loading {team.name} matches...</Typography>
      </Paper>
    );
  }
  if (state.error) return <Alert severity="error" sx={{ borderRadius: 3 }}>{state.error}</Alert>;

  const { matches, nextMatch, record } = state.data;
  const scorers = topScorers(matches);
  const m = matches.find((x) => x.id === picked) || matches[matches.length - 1];

  return (
    <Box>
      {nextMatch && <NextMatch match={nextMatch} />}

      <Fade in timeout={800}>
        <Box sx={{ mb: 2.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
          <Typography variant="h5" component="h2" sx={{ fontWeight: 800, color: 'white', letterSpacing: '-0.02em' }}>Match by match</Typography>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            <Chip label={leagueName} sx={{ backgroundColor: 'rgba(255,255,255,0.1)', color: 'white', border: '1px solid rgba(255,255,255,0.18)', fontWeight: 700 }} />
            {record && <Chip label={`W-D-L: ${record}`} sx={{ backgroundColor: 'rgba(255,255,255,0.1)', color: 'white', border: '1px solid rgba(255,255,255,0.18)', fontWeight: 700 }} />}
          </Box>
        </Box>
      </Fade>

      {matches.length === 0 && <Alert severity="info" sx={{ borderRadius: 3, mb: 4 }}>No finished matches in this competition yet.</Alert>}

      <ResultStrip
        label="Matches this season"
        selected={m?.id}
        onSelect={setPicked}
        items={matches.map((x) => ({ key: x.id, label: `${x.number} · ${x.home ? 'Home' : 'Away'}`, opponent: x.opponent, result: x.result, score: `${x.teamScore}–${x.opponentScore}` }))}
      />
      {m && (
        <Card sx={{ ...glass, borderRadius: 3, mb: 4 }}>
          <ResultHeading
            title={`Match ${m.number} · ${m.home ? 'Home' : 'Away'}`}
            date={fmtDate(m.date)}
            opponent={m.opponentName}
            result={m.result}
            score={`${m.teamScore}–${m.opponentScore}`}
            logo={m.opponentLogo && <Box component="img" key={m.id} {...darkLogo(m.opponentLogo)} alt="" sx={{ width: 44, height: 44, objectFit: 'contain' }} />}
          />
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: m.stats.length ? 'minmax(0, 5fr) minmax(0, 7fr)' : '1fr' }, gap: { xs: 3, md: 5 }, px: { xs: 2, md: 3 }, pt: 2.5 }}>
            <Box sx={{ pb: { md: 3 } }}>
              <Typography component="h4" sx={{ fontWeight: 700, color: 'primary.main', mb: 0.5 }}><Ico e="⚽" />Goals</Typography>
              {m.goals.length === 0 && <Typography sx={{ color: C.muted }}>No goals in this match.</Typography>}
              {m.goals.map((g, i) => (
                <Box key={`${g.player}-${g.minute}-${i}`} sx={{ display: 'flex', alignItems: 'baseline', gap: 1.5, py: 1, borderTop: i ? `1px solid ${C.line}` : 0 }}>
                  <Typography sx={{ width: 44, flexShrink: 0, fontWeight: 700, fontSize: '0.9rem', color: g.forTeam ? C.good : C.muted, fontVariantNumeric: 'tabular-nums' }}>{g.minute}</Typography>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography sx={{ fontWeight: g.forTeam ? 700 : 500, fontSize: '0.95rem', color: g.forTeam ? C.text : C.muted }}>{g.player}{g.penalty ? ' (pen)' : ''}{g.ownGoal ? ' (og)' : ''}{!g.forTeam ? ` · ${m.opponent}` : ''}</Typography>
                    {g.assist && <Typography sx={{ color: C.muted, fontSize: '0.82rem' }}>Assist: {g.assist}</Typography>}
                  </Box>
                </Box>
              ))}
            </Box>
            {m.stats.length > 0 && (
              <Comparison
                name="Match stats"
                away={m.stats.map((s) => ({ name: s.label, value: s.team, lowerIsBetter: /foul|card/i.test(s.label) }))}
                home={m.stats.map((s) => ({ name: s.label, value: s.opponent }))}
                awayTeam={{ logo: team.logo, abbreviation: team.abbr }}
                homeTeam={{ logo: m.opponentLogo, abbreviation: m.opponent }}
              />
            )}
          </Box>
        </Card>
      )}

      {scorers.length > 0 && (
        <Card sx={{ ...glass, mb: 4 }}>
          <CardContent sx={{ p: { xs: 2, md: 4 } }}>
            <Typography variant="h5" component="h2" sx={{ fontWeight: 800, letterSpacing: '-0.02em' }}>{team.name} top goal scorers</Typography>
            <Typography variant="body1" sx={{ color: 'text.secondary', mb: 2.5 }}>{leagueName} matches only.</Typography>
            <Paper elevation={0} sx={{ borderRadius: 3, overflow: 'auto', backgroundColor: 'transparent' }}>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ backgroundColor: C.raised }}>
                    {['Rank', 'Player', 'Goals', 'Assists', 'Match Breakdown'].map((h) => <TableCell key={h} sx={{ fontWeight: 700 }}>{h}</TableCell>)}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {scorers.map((p, i) => (
                    <TableRow key={p.name} sx={{ backgroundColor: i < 3 ? 'rgba(243,201,91,0.06)' : 'inherit' }}>
                      <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{MEDALS[i] && <Ico e={MEDALS[i]} size={22} />}#{i + 1}</TableCell>
                      <TableCell sx={{ fontWeight: i < 3 ? 700 : 400 }}>{p.name}</TableCell>
                      <TableCell><Chip label={p.goals} size="small" color={i < 3 ? 'primary' : 'default'} sx={{ fontWeight: 700, minWidth: 48 }} /></TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>{p.assists}</TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', gap: 0.5, flexWrap: { xs: 'nowrap', md: 'wrap' } }}>
                          {p.breakdown.map((b) => <Chip key={b} label={b} size="small" variant="outlined" sx={{ color: C.muted, borderColor: C.lineStrong }} />)}
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Paper>
          </CardContent>
        </Card>
      )}
    </Box>
  );
}
