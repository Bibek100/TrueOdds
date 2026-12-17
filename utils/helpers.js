export function extractPlayerStatsByCategory(gameData, teamId) {
  const stats = { passing: [], rushing: [], receiving: [] };

  if (gameData.boxscore && gameData.boxscore.players) {
    gameData.boxscore.players.forEach(teamData => {
      if (teamData.team && teamData.team.id === teamId && teamData.statistics) {
        teamData.statistics.forEach(statGroup => {
          const groupName = statGroup.name.toLowerCase();
          const labels = statGroup.labels; // ["C/ATT", "YDS", ...]
          if (statGroup.athletes && labels) {
            statGroup.athletes.forEach(athlete => {
              const statsArr = athlete.stats;
              const playerName = athlete.athlete.displayName;
              const id = athlete.athlete.id ? String(athlete.athlete.id) : null;
              const position = athlete.athlete.position?.abbreviation || 'N/A';

              // For each type, dynamically get YDS, TD
              let yards = "-", td = "-";
              if (groupName.includes("passing")) {
                const ydsIdx = labels.indexOf("YDS");
                const tdIdx = labels.indexOf("TD");
                yards = ydsIdx !== -1 ? statsArr[ydsIdx] : "-";
                td = tdIdx !== -1 ? statsArr[tdIdx] : "-";
                stats.passing.push({ id, name: playerName, position, yards, td });
              } else if (groupName.includes("rushing")) {
                const ydsIdx = labels.indexOf("YDS");
                const tdIdx = labels.indexOf("TD");
                yards = ydsIdx !== -1 ? statsArr[ydsIdx] : "-";
                td = tdIdx !== -1 ? statsArr[tdIdx] : "-";
                stats.rushing.push({ id, name: playerName, position, yards, td });
              } else if (groupName.includes("receiving")) {
                const ydsIdx = labels.indexOf("YDS");
                const tdIdx = labels.indexOf("TD");
                yards = ydsIdx !== -1 ? statsArr[ydsIdx] : "-";
                td = tdIdx !== -1 ? statsArr[tdIdx] : "-";
                stats.receiving.push({ id, name: playerName, position, yards, td });
              }
            });
          }
        });
      }
    });
  }
  return stats;
}
