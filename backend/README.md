# Dashboard V3 Backend - Real Event Scraping Service

This backend service uses **Puppeteer** to scrape **REAL events** from actual venue websites, bypassing CORS issues and anti-scraping measures.

## 🚀 Features

- **Real Event Scraping**: Uses Puppeteer to access actual venue websites
- **No CORS Issues**: Runs server-side, so no browser restrictions
- **Anti-Bot Protection**: Handles JavaScript-rendered content and dynamic loading
- **Smart Selectors**: Configurable CSS selectors for each venue
- **Event Validation**: Filters out navigation items and false positives
- **Rate Limiting**: Built-in delays to be respectful to venue websites

## 🏗️ Architecture

```
Frontend (React) → Backend API → Puppeteer → Venue Websites → Real Events
```

## 📦 Installation

```bash
cd backend
npm install
```

## 🚀 Running the Service

### Development Mode
```bash
npm run dev
```

### Production Mode
```bash
npm run build
npm start
```

## 🌐 API Endpoints

### Health Check
```
GET /health
```

### Scrape All Venues
```
POST /api/scrape
```

### Scrape Specific Venue
```
POST /api/scrape/:venue
```

### Get Venue List
```
GET /api/venues
```

## 🎯 Supported Venues

### Music Venues
- Roxie
- The Independent
- The Chapel
- The Knockout
- Brick and Mortar
- Ape Concerts
- Cafe du Nord

### Museums & Bookstores
- Green Apple Books
- City Lights
- City Arts

### Cycling Venues
- SF Rando
- Grizzly Peak Cyclists

## 🔧 Configuration

Each venue has configurable CSS selectors for:
- Event containers
- Event titles
- Dates
- Times
- Descriptions
- Costs
- Links

## 🛡️ Anti-Detection Features

- Custom user agent
- Realistic viewport settings
- Network idle waiting
- Respectful delays
- Error handling

## 📊 Event Data Structure

```typescript
interface ScrapedEvent {
  title: string;
  date: string;
  time?: string;
  location?: string;
  cost?: string;
  url?: string;
  source: string;
  venue: string;
  description?: string;
  category: string;
}
```

## 🚨 Important Notes

- **Respectful Scraping**: Built-in delays to avoid overwhelming venues
- **Error Handling**: Graceful fallbacks if venues change their structure
- **Validation**: Only returns events that pass quality checks
- **Rate Limiting**: Limits events per venue to prevent abuse

## 🔄 Integration with Frontend

The frontend will call these API endpoints to get real event data instead of trying to scrape directly from the browser.

## 🎉 Result

**REAL events from REAL venues** - no more fake data or CORS errors!
