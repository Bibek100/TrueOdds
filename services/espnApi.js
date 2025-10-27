import axios from 'axios';

const ESPN_BASE_URL = 'https://site.api.espn.com/apis/site/v2/sports/football';

class ESPNApiService {
  // Get NCAAF scoreboard data
  async getNCAAFScoreboard(date = null, week = null) {
    try {
      let url = `${ESPN_BASE_URL}/college-football/scoreboard`;
      const params = new URLSearchParams();
      
      if (date) params.append('dates', date);
      if (week) params.append('week', week);
      params.append('seasontype', '2'); // Regular season
      params.append('groups', '80'); // FBS Group
      //params.append('dates', '20240802-20250108');

      const queryString = params.toString();
      if (queryString) url += `?${queryString}`;

      const response = await axios.get(url);
      return response.data;
    } catch (error) {
      console.error('Error fetching NCAAF scoreboard:', error);
      throw error;
    }
  }

  // Get NFL scoreboard data
  async getNFLScoreboard(week = null) {
    try {
      let url = `${ESPN_BASE_URL}/nfl/scoreboard`;
      const params = new URLSearchParams();
      
      if (week) params.append('week', week);
      params.append('seasontype', '2'); // Regular season
      
      const queryString = params.toString();
      if (queryString) url += `?${queryString}`;

      const response = await axios.get(url);           
      console.log(response.data);
      return response.data;
    } catch (error) {
      console.error('Error fetching NFL scoreboard:', error);
      throw error;
    }
  }

  // Get College Football Rankings
  async getNCAAFRankings() {
    try {
      const url = `${ESPN_BASE_URL}/college-football/rankings`;
      console.log(url,"ranking")
      const response = await axios.get(url);
      console.log('NCAAF Rankings response:', response.data);
      return response.data;
    } catch (error) {
      console.error('Error fetching NCAAF rankings:', error);
      throw error;
    }
  }
 
  
  // Get NFL Standings
  async getNFLStandings() {
    try {
      const url = `${ESPN_BASE_URL}/nfl/standings`;
            console.log(url,"standing")

      const response = await axios.get(url);
      console.log('NFL Standings response:', response.data);
      return response.data;
    } catch (error) {
      console.error('Error fetching NFL standings:', error);
      throw error;
    }
  }

  // Get game details including player stats
  async getGameSummary(league, gameId) {
    try {
      const url = `${ESPN_BASE_URL}/${league}/summary?event=${gameId}`;
      const response = await axios.get(url);
      return response.data;
    } catch (error) {
      console.error('Error fetching game summary:', error);
      throw error;
    }
  }

  // Get NFL team season statistics (offensive and defensive)
  async getNFLTeamStats(teamId, year = 2025, seasonType = 2) {
    try {
      const url = `https://sports.core.api.espn.com/v2/sports/football/leagues/nfl/seasons/${year}/types/${seasonType}/teams/${teamId}/statistics/0`;
      const response = await axios.get(url);
      return response.data;
    } catch (error) {
      console.error(`Error fetching team stats for team ${teamId}:`, error);
      throw error;
    }
  }

  // Get win probability and game prediction for upcoming games
  async getGamePredictor(gameId) {
    try {
      const url = `https://sports.core.api.espn.com/v2/sports/football/leagues/nfl/events/${gameId}/competitions/${gameId}/predictor`;
      const response = await axios.get(url);
      return response.data;
    } catch (error) {
      console.error(`Error fetching game predictor for game ${gameId}:`, error);
      throw error;
    }
  }

  // Get team schedule to calculate defensive stats
  async getNFLTeamSchedule(teamId, year = 2025) {
    try {
      const url = `https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/${teamId}/schedule?season=${year}`;
      const response = await axios.get(url);
      return response.data;
    } catch (error) {
      console.error(`Error fetching team schedule for team ${teamId}:`, error);
      throw error;
    }
  }

  // Calculate defensive passing and rushing yards allowed per game
  async calculateDefensiveYardsAllowed(teamId, year = 2025) {
    try {
      const schedule = await this.getNFLTeamSchedule(teamId, year);

      let totalPassingYardsAllowed = 0;
      let totalRushingYardsAllowed = 0;
      let gamesPlayed = 0;

      // Filter for completed games only
      const completedGames = schedule.events?.filter(event =>
        event.competitions?.[0]?.status?.type?.completed === true
      ) || [];

      for (const event of completedGames) {
        const competition = event.competitions[0];
        const homeTeam = competition.competitors.find(c => c.homeAway === 'home');
        const awayTeam = competition.competitors.find(c => c.homeAway === 'away');

        // Determine which team is the opponent
        const isHomeTeam = homeTeam.team.id === teamId;
        const opponent = isHomeTeam ? awayTeam : homeTeam;

        // Get game summary to extract opponent's stats
        try {
          const gameSummary = await this.getGameSummary('nfl', event.id);

          // Find opponent's stats in boxscore
          if (gameSummary.boxscore?.teams) {
            const opponentStats = gameSummary.boxscore.teams.find(
              t => t.team.id === opponent.team.id
            );

            if (opponentStats?.statistics) {
              // Find passing and rushing yards
              const passingYards = opponentStats.statistics.find(
                s => s.name === 'passingYards' || s.name === 'netPassingYards'
              );
              const rushingYards = opponentStats.statistics.find(
                s => s.name === 'rushingYards'
              );

              if (passingYards) {
                totalPassingYardsAllowed += parseFloat(passingYards.displayValue.replace(/,/g, ''));
              }
              if (rushingYards) {
                totalRushingYardsAllowed += parseFloat(rushingYards.displayValue.replace(/,/g, ''));
              }
              gamesPlayed++;
            }
          }
        } catch (error) {
          console.error(`Error fetching game summary for game ${event.id}:`, error);
          // Continue to next game
        }
      }

      return {
        passingYardsAllowedPerGame: gamesPlayed > 0 ? parseFloat((totalPassingYardsAllowed / gamesPlayed).toFixed(1)) : 0,
        rushingYardsAllowedPerGame: gamesPlayed > 0 ? parseFloat((totalRushingYardsAllowed / gamesPlayed).toFixed(1)) : 0,
        gamesPlayed: gamesPlayed,
        totalPassingYardsAllowed: totalPassingYardsAllowed,
        totalRushingYardsAllowed: totalRushingYardsAllowed
      };
    } catch (error) {
      console.error(`Error calculating defensive yards allowed for team ${teamId}:`, error);
      return {
        passingYardsAllowedPerGame: null,
        rushingYardsAllowedPerGame: null,
        gamesPlayed: 0
      };
    }
  }

  // Get all NFL teams for ranking calculations
  async getAllNFLTeams(year = 2025) {
    try {
      const url = `https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams?limit=32`;
      const response = await axios.get(url);
      return response.data.sports[0].leagues[0].teams.map(t => ({
        id: t.team.id,
        name: t.team.displayName,
        abbreviation: t.team.abbreviation
      }));
    } catch (error) {
      console.error('Error fetching all NFL teams:', error);
      throw error;
    }
  }

  // Calculate rankings for defensive stats across all teams
  async calculateDefensiveRankings(homeTeamId, awayTeamId) {
    try {
      console.log('Calculating defensive rankings for matchup...');

      // Get all NFL teams
      const allTeams = await this.getAllNFLTeams();
      console.log(`Found ${allTeams.length} NFL teams`);

      // Calculate defensive stats for all teams
      const allDefensiveStats = [];

      // Use a batch approach - limit to reduce API calls for demo
      // In production, you might want to cache this data
      const teamsToAnalyze = allTeams.slice(0, 32); // All 32 teams

      for (const team of teamsToAnalyze) {
        try {
          const defensiveYards = await this.calculateDefensiveYardsAllowed(team.id);
          if (defensiveYards.gamesPlayed > 0) {
            allDefensiveStats.push({
              teamId: team.id,
              teamName: team.name,
              passingYardsAllowed: defensiveYards.passingYardsAllowedPerGame,
              rushingYardsAllowed: defensiveYards.rushingYardsAllowedPerGame
            });
          }
        } catch (error) {
          console.error(`Error calculating stats for team ${team.name}:`, error);
        }
      }

      // Sort and rank
      const passingRanked = [...allDefensiveStats]
        .filter(t => t.passingYardsAllowed > 0)
        .sort((a, b) => a.passingYardsAllowed - b.passingYardsAllowed); // Lower is better

      const rushingRanked = [...allDefensiveStats]
        .filter(t => t.rushingYardsAllowed > 0)
        .sort((a, b) => a.rushingYardsAllowed - b.rushingYardsAllowed); // Lower is better

      // Calculate rankings and percentiles
      const getStats = (teamId, rankedList, stat) => {
        const rank = rankedList.findIndex(t => t.teamId === teamId) + 1;
        const total = rankedList.length;
        const percentile = total > 0 ? ((total - rank + 1) / total) * 100 : 0; // Higher percentile = better defense
        return { rank, total, percentile };
      };

      return {
        passingDefense: {
          home: getStats(homeTeamId, passingRanked, 'passingYardsAllowed'),
          away: getStats(awayTeamId, passingRanked, 'passingYardsAllowed')
        },
        rushingDefense: {
          home: getStats(homeTeamId, rushingRanked, 'rushingYardsAllowed'),
          away: getStats(awayTeamId, rushingRanked, 'rushingYardsAllowed')
        }
      };
    } catch (error) {
      console.error('Error calculating defensive rankings:', error);
      return null;
    }
  }
}

export default new ESPNApiService();