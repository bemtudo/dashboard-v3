import express from 'express';
import cors from 'cors';
import { EventScraper } from './scraper';

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize the scraper
const scraper = new EventScraper();

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'Dashboard V3 Backend is running' });
});

// Scrape all venues endpoint
app.post('/api/scrape', async (req, res) => {
  try {
    console.log('Received scrape request');
    const events = await scraper.scrapeAllVenues();
    console.log(`Scraped ${events.length} total events`);
    res.json({ success: true, events, count: events.length });
  } catch (error) {
    console.error('Error during scraping:', error);
    res.status(500).json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
});

// Scrape specific venue endpoint
app.post('/api/scrape/:venue', async (req, res) => {
  try {
    const { venue } = req.params;
    console.log(`Received scrape request for venue: ${venue}`);
    const events = await scraper.scrapeVenue(venue);
    console.log(`Scraped ${events.length} events from ${venue}`);
    res.json({ success: true, venue, events, count: events.length });
  } catch (error) {
    console.error(`Error scraping venue ${req.params.venue}:`, error);
    res.status(500).json({ 
      success: false, 
      venue: req.params.venue,
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
});

// Debug venue endpoint
app.get('/api/debug/:venue', async (req, res) => {
  try {
    const { venue } = req.params;
    console.log(`Received debug request for venue: ${venue}`);
    const debugInfo = await scraper.debugVenue(venue);
    console.log(`Debug info for ${venue}:`, debugInfo);
    res.json({ success: true, venue, debugInfo });
  } catch (error) {
    console.error(`Error debugging venue ${req.params.venue}:`, error);
    res.status(500).json({ 
      success: false, 
      venue: req.params.venue,
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
});

// Inspect venue HTML endpoint
app.get('/api/inspect/:venue', async (req, res) => {
  try {
    const { venue } = req.params;
    console.log(`Received inspect request for venue: ${venue}`);
    const inspectInfo = await scraper.inspectVenueHTML(venue);
    console.log(`Inspect info for ${venue}:`, inspectInfo);
    res.json({ success: true, venue, inspectInfo });
  } catch (error) {
    console.error(`Error inspecting venue ${req.params.venue}:`, error);
    res.status(500).json({ 
      success: false, 
      venue: req.params.venue,
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
});

// Get venue list endpoint
app.get('/api/venues', (req, res) => {
  const venues = scraper.getVenueList();
  res.json({ success: true, venues });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Dashboard V3 Backend running on port ${PORT}`);
  console.log(`📊 Scraping service ready for real events!`);
});
