import React from 'react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import StatsDashboard from './components/StatsDashboard';
import HomePage from './components/HomePage';
import LegalPage from './components/LegalPage';
import AccuracyPage from './components/AccuracyPage';
import HowItWorksPage from './components/HowItWorksPage';
import LegendsPage from './components/LegendsPage';
import AssistCareerPage from './components/AssistCareerPage';
import SeasonLeadersPage from './components/SeasonLeadersPage';
import NflRecordsPage from './components/NflRecordsPage';
import NflSeasonLeadersPage from './components/NflSeasonLeadersPage';
import ParlayPage from './components/ParlayPage';
import { NavBar, Footer, PAGE_BACKGROUND } from './components/SiteChrome';
import { PlayerProvider } from './components/PlayerProfile';
import { SOCCER_LEAGUES } from './services/espn';

// The address after the # decides the screen: "#/" is the home page and
// "#/league/eng.1" is the dashboard on that league. Hash addresses keep
// refresh and the back button working on GitHub Pages.
const leagueFromHash = () => {
  const m = window.location.hash.match(/^#\/league\/([\w.-]+)/);
  return m && (m[1] === 'nfl' || m[1] in SOCCER_LEAGUES) ? m[1] : null;
};

const teamFromHash = () => window.location.hash.match(/^#\/league\/[\w.-]+\/team\/(\w+)$/)?.[1] || null;

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#1976d2',
    },
    secondary: {
      main: '#dc004e',
    },
  },
  typography: {
    fontFamily: 'Inter, "Segoe UI", Roboto, Arial, sans-serif',
    button: { textTransform: 'none' },
  },
});

const legalFromHash = () => {
  const m = window.location.hash.match(/^#\/(privacy|terms|accuracy|how-it-works|race-to-1000|road-to-500|season-leaders|nfl-records|nfl-season-leaders|parlays)$/);
  return m ? m[1] : null;
};

function App() {
  const [league, setLeague] = React.useState(leagueFromHash);
  const [legal, setLegal] = React.useState(legalFromHash);
  const [teamId, setTeamId] = React.useState(teamFromHash);
  React.useEffect(() => {
    const onHash = () => { setLeague(leagueFromHash()); setLegal(legalFromHash()); setTeamId(teamFromHash()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  const go = (hash) => { window.location.hash = hash; window.scrollTo(0, 0); };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <PlayerProvider>
      <div className="App" style={{ minHeight: '100vh', background: PAGE_BACKGROUND, backgroundAttachment: 'fixed' }}>
        <NavBar league={league} page={legal} onSearchPick={(o) => go(o.type === 'team' ? `#/league/${o.league}/team/${o.id}` : `#/league/${o.league}`)} />
        {league
          ? <StatsDashboard league={league} teamId={teamId} onLeagueChange={(l) => go(`#/league/${l}`)} onTeamChange={(l, id) => { window.location.hash = `#/league/${l}/team/${id}`; }} />
          : legal === 'accuracy' ? <AccuracyPage /> : legal === 'race-to-1000' ? <LegendsPage /> : legal === 'road-to-500' ? <AssistCareerPage /> : legal === 'season-leaders' ? <SeasonLeadersPage /> : legal === 'nfl-records' ? <NflRecordsPage /> : legal === 'nfl-season-leaders' ? <NflSeasonLeadersPage /> : legal === 'parlays' ? <ParlayPage /> : legal === 'how-it-works' ? <HowItWorksPage onOpenLeague={(l) => go(`#/league/${l}`)} /> : legal ? <LegalPage page={legal} /> : <HomePage onOpenTeam={(l, id) => go(`#/league/${l}/team/${id}`)} />}
        <Footer />
      </div>
      </PlayerProvider>
    </ThemeProvider>
  );
}

export default App;
