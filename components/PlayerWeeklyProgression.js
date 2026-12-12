import React from 'react';
import { Accordion, AccordionSummary, AccordionDetails } from '@mui/material';
import { ExpandMore } from '@mui/icons-material';
import {
  Card, CardContent, Typography, Box, Table, TableBody,
  TableRow, TableCell, TableHead
} from '@mui/material';

const PlayerWeeklyProgression = ({ weeklyData, teamName }) => {
  // Collect all unique players and their weekly stats
  const collectPlayerStats = () => {
    const players = {};

    weeklyData.forEach(week => {
      // Passing
      week.passing?.forEach(p => {
        if (!players[p.name]) {
          players[p.name] = {
            name: p.name,
            type: 'Passing',
            yards: {},
            tds: {}
          };
        }
        players[p.name].yards[week.week] = p.yards || 0;
        players[p.name].tds[week.week] = p.touchdowns || 0;
      });

      // Rushing
      week.rushing?.forEach(p => {
        if (!players[p.name]) {
          players[p.name] = {
            name: p.name,
            type: 'Rushing',
            yards: {},
            tds: {}
          };
        }
        players[p.name].yards[week.week] = p.yards || 0;
        players[p.name].tds[week.week] = p.td || 0;
      });

      // Receiving
      week.receiving?.forEach(p => {
        if (!players[p.name]) {
          players[p.name] = {
            name: p.name,
            type: 'Receiving',
            yards: {},
            tds: {}
          };
        }
        players[p.name].yards[week.week] = p.yards || 0;
        players[p.name].tds[week.week] = p.td || 0;
      });
    });

    return Object.values(players);
  };

  const players = collectPlayerStats();
  // Only include weeks with completed games
  const completedWeeks = weeklyData
    .filter(w => w.gameStatus === 'post' || w.result) // Only completed games
    .map(w => w.week);
  const allWeeks = [...new Set(completedWeeks)].sort((a, b) => a - b);

  // Filter out players who have too many weeks with 0 TDs
  const filteredPlayers = players.filter(player => {
    const tdValues = allWeeks.map(week => player.tds[week] || 0);
    const totalTDs = tdValues.reduce((sum, val) => sum + val, 0);
    const weeksWithTDs = tdValues.filter(td => td > 0).length;

    // Only show players who have at least some TD production
    // OR if they're a QB (passing) with significant yards
    if (player.type === 'Passing') {
      return totalTDs > 0; // Show QBs who threw at least 1 TD
    }

    // For RBs and WRs, only show if they have TDs in at least 2 weeks OR total TDs >= 2
    return weeksWithTDs >= 2 || totalTDs >= 2;
  });

  if (filteredPlayers.length === 0) return null;

  return (
    <Accordion disableGutters elevation={0} sx={{ mt: 4, borderRadius: '12px !important', background: 'white', '&:before': { display: 'none' } }}>
      <AccordionSummary expandIcon={<ExpandMore />} sx={{ px: 3 }}>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>Player numbers, week by week</Typography>
          <Typography variant="body2" color="text.secondary">Yards and touchdowns for each regular scorer in every game so far.</Typography>
        </Box>
      </AccordionSummary>
      <AccordionDetails sx={{ px: 3, pb: 3 }}>

        <Box sx={{ overflowX: 'auto' }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 700, minWidth: 180 }}>Player</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Stat</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Weekly Values</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredPlayers.map((player, idx) => {
                const yardValues = allWeeks.map(week => player.yards[week] || 0);
                const tdValues = allWeeks.map(week => player.tds[week] || 0);

                return (
                  <React.Fragment key={idx}>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 600 }} rowSpan={2}>
                        {player.name}
                        <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary' }}>
                          {player.type}
                        </Typography>
                      </TableCell>
                      <TableCell>Yards</TableCell>
                      <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.9rem' }}>
                        {yardValues.join(', ')}
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell>TD</TableCell>
                      <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.9rem', color: '#d32f2f' }}>
                        {tdValues.join(', ')}
                      </TableCell>
                    </TableRow>
                  </React.Fragment>
                );
              })}
            </TableBody>
          </Table>
        </Box>
      </AccordionDetails>
    </Accordion>
  );
};

export default PlayerWeeklyProgression;
