import React from 'react';
import { Card, CardContent, Container, Typography } from '@mui/material';

const PAGES = {
  privacy: {
    title: 'Privacy',
    sections: [
      ['What we collect', 'Very little. This site has no accounts, no sign-in and no forms, and it does not use cookies. It counts visits, as described next, and stores nothing that identifies you.'],
      ['Visitor counting', 'We use GoatCounter to count how many times each page is viewed. It records the page, the site that linked you here, your browser and screen size, and your country. It sets no cookies, does not store your IP address and does not follow you to other sites. GoatCounter handles this under its own privacy policy.'],
      ['Requests your browser makes', 'To show scores, stats and odds, your browser asks ESPN\'s public data feeds for them directly, and loads team logos from ESPN and the page font from Google Fonts. News and video cards load their pictures from the outlet or from YouTube, and the Race to 1,000 page loads player photos from Wikimedia Commons and may read career totals from Wikipedia. Those services see your IP address, as any website you visit does, and handle it under their own privacy policies.'],
      ['Hosting', 'The site is served by GitHub Pages, which may keep standard server logs under GitHub\'s privacy statement.'],
      ['Changes', 'If the site starts collecting anything, this page will be updated first.'],
    ],
  },
  terms: {
    title: 'Terms of use',
    sections: [
      ['Information only', 'Everything here is general information for adults. It is not betting, financial or legal advice, and no outcome is guaranteed. You are responsible for your own decisions.'],
      ['No betting service', 'This site does not take bets, hold money or act for any bookmaker. Check that betting is legal where you live and that you are old enough before placing a bet anywhere.'],
      ['Accuracy', 'Scores, stats and odds come from third-party feeds and can be late, incomplete or wrong. Win chances are calculated from bookmaker prices and are estimates. Always confirm prices with the bookmaker.'],
      ['Third parties', 'This project is independent. It is not affiliated with or endorsed by ESPN, the NFL, UEFA, any league, club or bookmaker. Names and logos belong to their owners.'],
      ['No warranty', 'The site is provided as it is, without warranty of any kind, and may change or be unavailable at any time.'],
    ],
  },
};

export default function LegalPage({ page }) {
  const { title, sections } = PAGES[page];
  return (
    <Container maxWidth="md" sx={{ py: { xs: 4, md: 6 } }}>
      <Card sx={{ borderRadius: 4, background: '#fff', boxShadow: '0 8px 32px rgba(0,0,0,0.1)' }}>
        <CardContent sx={{ p: { xs: 3, md: 5 } }}>
          <Typography variant="h4" component="h1" sx={{ fontWeight: 800, color: 'primary.main', mb: 3 }}>{title}</Typography>
          {sections.map(([heading, text]) => (
            <React.Fragment key={heading}>
              <Typography variant="h6" component="h2" sx={{ fontWeight: 700, mt: 3, mb: 0.5 }}>{heading}</Typography>
              <Typography color="text.secondary">{text}</Typography>
            </React.Fragment>
          ))}
        </CardContent>
      </Card>
    </Container>
  );
}
