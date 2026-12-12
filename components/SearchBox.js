import React from 'react';
import { Autocomplete, Box, InputAdornment, TextField, Typography } from '@mui/material';
import { Search } from '@mui/icons-material';
import { getSearchIndex } from '../services/espn';

const plain = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// Finds a team or competition by name and opens its page.
export default function SearchBox({ onPick }) {
  const [options, setOptions] = React.useState([]);
  const [loading, setLoading] = React.useState(false);
  const [text, setText] = React.useState('');
  const load = () => {
    if (options.length || loading) return;
    setLoading(true);
    getSearchIndex().then(setOptions).catch(() => {}).finally(() => setLoading(false));
  };
  return (
    <Autocomplete
      size="small"
      options={options}
      loading={loading}
      value={null}
      inputValue={text}
      onInputChange={(_, v, reason) => setText(reason === 'reset' ? '' : v)}
      onOpen={load}
      onChange={(_, o) => { if (o) { onPick(o); setText(''); } }}
      blurOnSelect
      clearOnBlur
      autoHighlight
      groupBy={(o) => o.group}
      getOptionLabel={(o) => o.name}
      isOptionEqualToValue={(a, b) => a.type === b.type && a.league === b.league && a.id === b.id}
      filterOptions={(list, { inputValue }) => {
        const q = plain(inputValue.trim());
        if (!q) return list.filter((o) => o.type === 'league');
        const hit = (o) => plain(o.name).includes(q) || plain(o.abbr) === q;
        const rank = (o) => (plain(o.name).startsWith(q) ? 0 : plain(o.name).split(' ').some((w) => w.startsWith(q)) || plain(o.abbr) === q ? 1 : 2);
        const best = list.filter(hit).sort((x, y) => rank(x) - rank(y)).slice(0, 12);
        // Options must stay together by group; groups keep the order of their best match.
        const groups = [...new Set(best.map((o) => o.group))];
        return best.sort((x, y) => groups.indexOf(x.group) - groups.indexOf(y.group));
      }}
      noOptionsText={text ? 'No team or league with that name' : 'Type a team or league'}
      loadingText="Loading teams…"
      popupIcon={null}
      renderOption={(props, o) => {
        const { key, ...rest } = props;
        return (
          <Box component="li" key={`${o.type}:${o.league}:${o.id}`} {...rest} sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
            {o.logo ? <Box component="img" src={o.logo} alt="" sx={{ width: 22, height: 22, objectFit: 'contain' }} /> : <Box sx={{ width: 22 }} />}
            <Typography sx={{ fontSize: '0.9rem', fontWeight: 600 }}>{o.name}</Typography>
          </Box>
        );
      }}
      renderInput={(params) => (
        <TextField
          {...params}
          placeholder="Search teams and leagues"
          inputProps={{ ...params.inputProps, 'aria-label': 'Search teams and leagues' }}
          InputProps={{ ...params.InputProps, startAdornment: <InputAdornment position="start"><Search sx={{ color: 'rgba(255,255,255,0.6)', fontSize: 20 }} /></InputAdornment> }}
        />
      )}
      sx={{
        width: '100%',
        '& .MuiOutlinedInput-root': { color: 'white', fontSize: '0.9rem', borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.07)', '& fieldset': { borderColor: 'rgba(255,255,255,0.16)' }, '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.35)' }, '&.Mui-focused fieldset': { borderColor: '#4a9bdc' } },
        '& input::placeholder': { color: 'rgba(255,255,255,0.6)', opacity: 1 },
        '& .MuiAutocomplete-clearIndicator': { color: 'rgba(255,255,255,0.7)' },
      }}
    />
  );
}
