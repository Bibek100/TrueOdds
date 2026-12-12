import React, { useEffect, useState } from 'react';
import { Alert, Box, Card, CardContent, Chip, CircularProgress, Container, Paper, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import { getSnapshot } from '../services/snapshots';

const glass = { borderRadius: 4, background: '#fff', boxShadow: '0 8px 32px rgba(0,0,0,0.1)' };
const pct = (n, d) => (d ? `${Math.round((n / d) * 100)}%` : '–');
const day = (iso) => new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
const head = { fontWeight: 700 };

function Stat({ label, value, note }) {
  return (
    <Paper sx={{ p: 3, borderRadius: 3, textAlign: 'center', flex: '1 1 200px' }}>
      <Typography variant="h3" sx={{ fontWeight: 800, color: 'primary.main' }}>{value}</Typography>
      <Typography sx={{ fontWeight: 700 }}>{label}</Typography>
      {note && <Typography variant="caption" color="text.secondary">{note}</Typography>}
    </Paper>
  );
}

// Shows how the published win chances compared with what actually happened.
export default function AccuracyPage() {
  const [state, setState] = useState({ loading: true, data: null });
  useEffect(() => {
    let cancelled = false;
    getSnapshot('accuracy.json', { maxAgeMs: null }).then((data) => !cancelled && setState({ loading: false, data }));
    return () => { cancelled = true; };
  }, []);

  const data = state.data;
  const settled = data?.overall.games || 0;
  const sideName = (g, side) => (side === 'home' ? g.home : side === 'away' ? g.away : 'Draw');

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 } }}>
      <Typography variant="h3" component="h1" sx={{ fontWeight: 800, color: 'white', textAlign: 'center', mb: 1, fontSize: { xs: '2rem', md: '3rem' } }}>Track record</Typography>
      <Typography sx={{ color: 'rgba(255,255,255,0.92)', textAlign: 'center', maxWidth: 760, mx: 'auto', mb: 4 }}>
        Every game's win chances are saved before kick-off and compared with the real result afterwards. Nothing is edited or removed after the fact.
      </Typography>

      {state.loading ? (
        <Paper sx={{ ...glass, p: 5, textAlign: 'center' }}><CircularProgress /></Paper>
      ) : !data ? (
        <Alert severity="info" sx={{ borderRadius: 3 }}>The track record is not available yet. It appears once the first results have been recorded.</Alert>
      ) : (
        <>
          <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap', mb: 4 }}>
            <Stat label="Favourite won" value={pct(data.overall.favouriteWon, settled)} note={`${data.overall.favouriteWon} of ${settled} finished games`} />
            <Stat label="Games recorded" value={settled + data.pending} note={`${data.pending} waiting for a result`} />
            <Stat label="Tracking since" value={data.trackingSince ? day(data.trackingSince) : '–'} />
          </Box>

          {settled === 0 ? (
            <Alert severity="info" sx={{ borderRadius: 3 }}>No recorded game has finished yet. Results will appear here as games are played.</Alert>
          ) : (
            <>
              <Card sx={{ ...glass, mb: 4 }}>
                <CardContent sx={{ p: { xs: 2, md: 4 } }}>
                  <Typography variant="h5" component="h2" sx={{ fontWeight: 800, color: 'primary.main', mb: 1 }}>Were the percentages right?</Typography>
                  <Typography color="text.secondary" sx={{ mb: 2 }}>
                    If the win chances are sound, favourites given about 60% should win about 60% of the time. Small samples swing a lot, so read each row with its game count.
                  </Typography>
                  <Paper sx={{ borderRadius: 3, overflow: 'auto' }}>
                    <Table size="small">
                      <TableHead>
                        <TableRow sx={{ backgroundColor: 'rgba(25, 118, 210, 0.1)' }}>
                          <TableCell sx={head}>Favourite's win chance</TableCell>
                          <TableCell align="center" sx={head}>Games</TableCell>
                          <TableCell align="center" sx={head}>Expected to win</TableCell>
                          <TableCell align="center" sx={head}>Actually won</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {data.byConfidence.filter((b) => b.games > 0).map((b) => (
                          <TableRow key={b.from}>
                            <TableCell sx={head}>{Math.round(b.from * 100)}% to {Math.round(b.to * 100)}%</TableCell>
                            <TableCell align="center">{b.games}</TableCell>
                            <TableCell align="center">{Math.round(b.expected * 100)}%</TableCell>
                            <TableCell align="center"><Chip label={pct(b.favouriteWon, b.games)} color="primary" size="small" sx={{ fontWeight: 800, minWidth: 52 }} /></TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </Paper>
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 2 }}>
                    {data.byLeague.map((l) => <Chip key={l.league} variant="outlined" label={`${l.league}: ${l.favouriteWon} of ${l.games}`} sx={{ fontWeight: 600 }} />)}
                  </Box>
                </CardContent>
              </Card>

              <Card sx={glass}>
                <CardContent sx={{ p: { xs: 2, md: 4 } }}>
                  <Typography variant="h5" component="h2" sx={{ fontWeight: 800, color: 'primary.main', mb: 2 }}>Latest results</Typography>
                  <Paper sx={{ borderRadius: 3, overflow: 'auto' }}>
                    <Table size="small">
                      <TableHead>
                        <TableRow sx={{ backgroundColor: 'rgba(25, 118, 210, 0.1)' }}>
                          {['Date', 'Game', 'Favourite', 'Score', 'Outcome'].map((h) => <TableCell key={h} sx={head}>{h}</TableCell>)}
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {data.recent.map((g) => (
                          <TableRow key={`${g.date}-${g.home}`}>
                            <TableCell sx={{ whiteSpace: 'nowrap' }}>{day(g.date)}</TableCell>
                            <TableCell><b>{g.home}</b> v <b>{g.away}</b><Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>{g.league}</Typography></TableCell>
                            <TableCell>{sideName(g, g.favourite)} ({Math.round(g.favouriteProb * 100)}%)</TableCell>
                            <TableCell sx={head}>{g.score}</TableCell>
                            <TableCell><Chip size="small" label={g.result === g.favourite ? 'Favourite won' : 'Upset'} color={g.result === g.favourite ? 'success' : 'default'} sx={{ fontWeight: 700 }} /></TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </Paper>
                </CardContent>
              </Card>
            </>
          )}
        </>
      )}
    </Container>
  );
}
