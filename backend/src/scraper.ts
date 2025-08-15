import puppeteer, { Browser, Page } from 'puppeteer';

export interface ScrapedEvent {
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

export interface VenueConfig {
  name: string;
  url: string;
  category: string;
  selectors: {
    container: string;
    title: string;
    date: string;
    time?: string;
    description?: string;
    cost?: string;
    link?: string;
  };
}

export class EventScraper {
  private browser: Browser | null = null;
  private venues: VenueConfig[] = [];

  constructor() {
    this.initializeVenues();
  }

  private initializeVenues() {
    this.venues = [
      // Music Venues
      {
        name: 'Roxie',
        url: 'https://roxie.com/calendar/',
        category: 'music',
        selectors: {
          container: '.event, .show, .calendar-event',
          title: '.event-title, .show-title, h3, h4',
          date: '.event-date, .show-date, .date, time',
          time: '.event-time, .show-time, .time',
          description: '.event-description, .show-description, p',
          cost: '.price, .cost, .ticket-price',
          link: 'a[href]'
        }
      },
      {
        name: 'The Independent',
        url: 'https://www.theindependentsf.com/',
        category: 'music',
        selectors: {
          container: '.event, .show, .concert',
          title: '.event-title, .show-title, h3, h4',
          date: '.event-date, .show-date, .date',
          time: '.event-time, .show-time, .time',
          description: '.event-description, .show-description',
          cost: '.price, .cost, .ticket-price',
          link: 'a[href]'
        }
      },
      {
        name: 'The Chapel',
        url: 'https://thechapelsf.com/music/',
        category: 'music',
        selectors: {
          container: '.event, .show, .concert',
          title: '.event-title, .show-title, h3, h4',
          date: '.event-date, .show-date, .date',
          time: '.event-time, .show-time, .time',
          description: '.event-description, .show-description',
          cost: '.price, .cost, .ticket-price',
          link: 'a[href]'
        }
      },
      {
        name: 'The Knockout',
        url: 'https://theknockoutsf.com/calendar2',
        category: 'music',
        selectors: {
          container: '.event, .show, .calendar-event',
          title: '.event-title, .show-title, h3, h4',
          date: '.event-date, .show-date, .date',
          time: '.event-time, .show-time, .time',
          description: '.event-description, .show-description',
          cost: '.price, .cost, .ticket-price',
          link: 'a[href]'
        }
      },
      {
        name: 'Brick and Mortar',
        url: 'https://www.brickandmortarmusic.com/calendar/',
        category: 'music',
        selectors: {
          container: '.event, .show, .calendar-event',
          title: '.event-title, .show-title, h3, h4',
          date: '.event-date, .show-date, .date',
          time: '.event-time, .show-time, .time',
          description: '.event-description, .show-description',
          cost: '.price, .cost, .ticket-price',
          link: 'a[href]'
        }
      },
      {
        name: 'Ape Concerts',
        url: 'https://apeconcerts.com/calendar/',
        category: 'music',
        selectors: {
          container: '.event, .show, .concert',
          title: '.event-title, .show-title, h3, h4',
          date: '.event-date, .show-date, .date',
          time: '.event-time, .show-time, .time',
          description: '.event-description, .show-description',
          cost: '.price, .cost, .ticket-price',
          link: 'a[href]'
        }
      },
      {
        name: 'Cafe du Nord',
        url: 'https://cafedunord.com/',
        category: 'music',
        selectors: {
          container: '.event, .show, .concert',
          title: '.event-title, .show-title, h3, h4',
          date: '.event-date, .show-date, .date',
          time: '.event-time, .show-time, .time',
          description: '.event-description, .show-description',
          cost: '.price, .cost, .ticket-price',
          link: 'a[href]'
        }
      },

      // Museums & Bookstores
      {
        name: 'Green Apple Books',
        url: 'https://greenapplebooks.com/events/calendar',
        category: 'museums',
        selectors: {
          container: '.event, .calendar-event, .event-item',
          title: '.event-title, .event-name, h3, h4',
          date: '.event-date, .date, time',
          time: '.event-time, .time',
          description: '.event-description, .description, p',
          cost: '.price, .cost',
          link: 'a[href]'
        }
      },
      {
        name: 'City Lights',
        url: 'https://citylights.com/events/',
        category: 'museums',
        selectors: {
          container: '.event, .calendar-event, .event-item',
          title: '.event-title, .event-name, h3, h4',
          date: '.event-date, .date, time',
          time: '.event-time, .time',
          description: '.event-description, .description, p',
          cost: '.price, .cost',
          link: 'a[href]'
        }
      },
      {
        name: 'City Arts',
        url: 'https://www.cityarts.net/events/',
        category: 'museums',
        selectors: {
          container: '.event, .calendar-event, .event-item',
          title: '.event-title, .event-name, h3, h4',
          date: '.event-date, .date, time',
          time: '.event-time, .time',
          description: '.event-description, .description, p',
          cost: '.price, .cost',
          link: 'a[href]'
        }
      },

      // Cycling Venues
      {
        name: 'SF Rando',
        url: 'https://sfrandonneurs.org/',
        category: 'cycling',
        selectors: {
          container: '.event, .ride, .event-ride',
          title: '.event-title, .ride-title, h3, h4',
          date: '.event-date, .ride-date, .date',
          time: '.event-time, .ride-time, .time',
          description: '.event-description, .ride-description, p',
          cost: '.price, .cost',
          link: 'a[href]'
        }
      },
      {
        name: 'Grizzly Peak Cyclists',
        url: 'https://www.grizz.org/rides/',
        category: 'cycling',
        selectors: {
          container: '.event, .ride, .event-ride',
          title: '.event-title, .ride-title, h3, h4',
          date: '.event-date, .ride-date, .date',
          time: '.event-time, .ride-time, .time',
          description: '.event-description, .ride-description, p',
          cost: '.price, .cost',
          link: 'a[href]'
        }
      }
    ];
  }

  public getVenueList() {
    return this.venues.map(venue => ({
      name: venue.name,
      category: venue.category,
      url: venue.url
    }));
  }

  public async scrapeAllVenues(): Promise<ScrapedEvent[]> {
    console.log('🚀 Starting to scrape all venues with Puppeteer...');
    
    try {
      await this.initializeBrowser();
      const allEvents: ScrapedEvent[] = [];

      for (const venue of this.venues) {
        try {
          console.log(`📊 Scraping ${venue.name} (${venue.url})`);
          const events = await this.scrapeVenueWithConfig(venue);
          console.log(`✅ ${venue.name}: Found ${events.length} events`);
          allEvents.push(...events);
        } catch (error) {
          console.error(`❌ Error scraping ${venue.name}:`, error);
        }
      }

      console.log(`🎉 Scraping complete! Total events: ${allEvents.length}`);
      return allEvents;
    } finally {
      await this.closeBrowser();
    }
  }

  public async scrapeVenue(venueName: string): Promise<ScrapedEvent[]> {
    const venue = this.venues.find(v => v.name === venueName);
    if (!venue) {
      throw new Error(`Venue not found: ${venueName}`);
    }

    return this.scrapeVenueWithConfig(venue);
  }

  private async scrapeVenueWithConfig(venue: VenueConfig): Promise<ScrapedEvent[]> {
    if (!this.browser) {
      throw new Error('Browser not initialized');
    }

    const page = await this.browser.newPage();
    
    try {
      // Set user agent to avoid detection
      await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
      
      // Set viewport
      await page.setViewport({ width: 1920, height: 1080 });
      
      console.log(`🌐 Navigating to ${venue.url}`);
      await page.goto(venue.url, { waitUntil: 'networkidle2', timeout: 30000 });
      
      // Wait for content to load
      await page.waitForTimeout(2000);
      
      // Try to find event containers
      const eventElements = await page.$$(venue.selectors.container);
      console.log(`🔍 Found ${eventElements.length} potential event elements`);
      
      if (eventElements.length === 0) {
        console.log(`⚠️ No events found with selector: ${venue.selectors.container}`);
        return [];
      }

      const events: ScrapedEvent[] = [];
      
      for (let i = 0; i < Math.min(eventElements.length, 20); i++) { // Limit to 20 events per venue
        try {
          const event = await this.extractEventFromElement(eventElements[i], venue);
          if (event && this.isValidEvent(event)) {
            events.push(event);
          }
        } catch (error) {
          console.error(`Error extracting event ${i}:`, error);
        }
      }

      console.log(`✅ Successfully extracted ${events.length} valid events from ${venue.name}`);
      return events;
      
    } catch (error) {
      console.error(`❌ Error scraping ${venue.name}:`, error);
      throw error;
    } finally {
      await page.close();
    }
  }

  private async extractEventFromElement(element: any, venue: VenueConfig): Promise<ScrapedEvent | null> {
    try {
      // Extract title
      const titleElement = await element.$(venue.selectors.title);
      const title = titleElement ? await titleElement.evaluate((el: Element) => el.textContent?.trim()) : null;
      
      if (!title || title.length < 3) {
        return null;
      }

      // Extract date
      const dateElement = await element.$(venue.selectors.date);
      const dateText = dateElement ? await dateElement.evaluate((el: Element) => el.textContent?.trim()) : null;
      
      if (!dateText) {
        return null;
      }

      const date = this.normalizeDate(dateText);
      
      // Extract time
      let time: string | undefined;
      if (venue.selectors.time) {
        const timeElement = await element.$(venue.selectors.time);
        time = timeElement ? await timeElement.evaluate((el: Element) => el.textContent?.trim()) : undefined;
      }

      // Extract description
      let description: string | undefined;
      if (venue.selectors.description) {
        const descElement = await element.$(venue.selectors.description);
        description = descElement ? await descElement.evaluate((el: Element) => el.textContent?.trim()) : undefined;
      }

      // Extract cost
      let cost: string | undefined;
      if (venue.selectors.cost) {
        const costElement = await element.$(venue.selectors.cost);
        cost = costElement ? await costElement.evaluate((el: Element) => el.textContent?.trim()) : undefined;
      }

      // Extract link
      let url: string | undefined;
      if (venue.selectors.link) {
        const linkElement = await element.$(venue.selectors.link);
        url = linkElement ? await linkElement.evaluate((el: Element) => el.getAttribute('href')) : undefined;
        if (url && !url.startsWith('http')) {
          url = new URL(url, venue.url).href;
        }
      }

      return {
        title,
        date,
        time,
        location: venue.name,
        cost: cost || 'TBD',
        url,
        source: venue.name,
        venue: venue.name,
        description,
        category: venue.category
      };
      
    } catch (error) {
      console.error('Error extracting event data:', error);
      return null;
    }
  }

  private isValidEvent(event: ScrapedEvent): boolean {
    // Skip navigation items and generic content
    const invalidTitles = ['home', 'about', 'contact', 'login', 'sign up', 'search', 'menu', 'navigation'];
    const titleLower = event.title.toLowerCase();
    
    if (invalidTitles.some(invalid => titleLower.includes(invalid))) {
      return false;
    }
    
    if (event.title.length < 3 || event.title.length > 200) {
      return false;
    }
    
    if (!event.date || event.date.length < 5) {
      return false;
    }
    
    return true;
  }

  private normalizeDate(dateString: string): string {
    try {
      // Handle various date formats
      let date: Date;
      
      if (dateString.includes('T')) {
        date = new Date(dateString);
      } else if (dateString.includes('/')) {
        date = new Date(dateString);
      } else if (dateString.includes('-')) {
        date = new Date(dateString);
      } else if (dateString.includes(' ')) {
        date = new Date(dateString);
      } else {
        date = new Date(dateString);
      }
      
      if (isNaN(date.getTime())) {
        // Try to extract date from common text patterns
        const monthPattern = /(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i;
        const monthMatch = dateString.match(monthPattern);
        if (monthMatch) {
          const monthNames = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
          const monthIndex = monthNames.indexOf(monthMatch[0].toLowerCase());
          const currentYear = new Date().getFullYear();
          date = new Date(currentYear, monthIndex, 1);
          
          if (!isNaN(date.getTime())) {
            return date.toISOString().split('T')[0];
          }
        }
        
        return new Date().toISOString().split('T')[0];
      }
      
      return date.toISOString().split('T')[0];
    } catch (error) {
      return new Date().toISOString().split('T')[0];
    }
  }

  private async initializeBrowser() {
    console.log('🌐 Initializing Puppeteer browser...');
    this.browser = await puppeteer.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--no-first-run',
        '--no-zygote',
        '--disable-gpu'
      ]
    });
    console.log('✅ Browser initialized');
  }

  private async closeBrowser() {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
      console.log('🔒 Browser closed');
    }
  }
}
