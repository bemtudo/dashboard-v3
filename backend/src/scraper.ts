import puppeteer, { Browser, Page } from 'puppeteer';
import * as cheerio from 'cheerio';
import axios from 'axios';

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
  useCheerio: boolean; // Use Cheerio for static sites, Puppeteer for dynamic ones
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
  private venues: VenueConfig[] = [
    // The Chapel - Dynamic site, needs Puppeteer
    {
      name: 'The Chapel',
      url: 'https://thechapelsf.com/music/',
      category: 'music',
      useCheerio: false, // Puppeteer for dynamic
      selectors: {
        container: '.event-item, .event, [class*="event"]',
        title: 'h1, h2, h3, .title, [class*="title"]',
        date: '.date, .time, [class*="date"]',
        time: '.time, [class*="time"]',
        description: '.description, .desc, [class*="description"]',
        cost: '.price, .cost, [class*="price"]',
        link: 'a[href]'
      }
    },
    
    // The Independent - Dynamic site, needs Puppeteer
    {
      name: 'The Independent',
      url: 'https://www.theindependentsf.com/',
      category: 'music',
      useCheerio: false, // Puppeteer for dynamic
      selectors: {
        container: '.event-item, .event, [class*="event"]',
        title: 'h1, h2, h3, .title, [class*="title"]',
        date: '.date, .time, [class*="date"]',
        time: '.time, [class*="time"]',
        description: '.description, .desc, [class*="description"]',
        cost: '.price, .cost, [class*="price"]',
        link: 'a[href]'
      }
    },
    
    // The Knockout - Static site, use Cheerio
    {
      name: 'The Knockout',
      url: 'https://theknockoutsf.com/',
      category: 'music',
      useCheerio: true, // Cheerio for static
      selectors: {
        container: '.event-item, .event, [class*="event"]',
        title: 'h1, h2, h3, .title, [class*="title"]',
        date: '.date, .time, [class*="date"]',
        time: '.time, [class*="time"]',
        description: '.description, .desc, [class*="description"]',
        cost: '.price, .cost, [class*="price"]',
        link: 'a[href]'
      }
    },
    
    // Brick and Mortar - Static site, use Cheerio
    {
      name: 'Brick and Mortar',
      url: 'https://www.brickandmortarmusic.com/calendar/',
      category: 'music',
      useCheerio: true, // Cheerio for static
      selectors: {
        container: '.event-item, .event, [class*="event"]',
        title: 'h1, h2, h3, .title, [class*="title"]',
        date: '.date, .time, [class*="date"]',
        time: '.time, [class*="time"]',
        description: '.description, .desc, [class*="description"]',
        cost: '.price, .cost, [class*="price"]',
        link: 'a[href]'
      }
    },
    
    // APE Concerts - Dynamic site, use Puppeteer
    {
      name: 'APE Concerts',
      url: 'https://apeconcerts.com/',
      category: 'music',
      useCheerio: false, // Puppeteer for dynamic
      selectors: {
        container: '.event-item, .event, [class*="event"], [class*="show"]',
        title: 'h1, h2, h3, .title, [class*="title"]',
        date: '.date, .time, [class*="date"]',
        time: '.time, [class*="time"]',
        description: '.description, .desc, [class*="description"]',
        cost: '.price, .cost, [class*="price"]',
        link: 'a[href]'
      }
    },
    
    // Cafe du Nord - Dynamic site, use Puppeteer due to Event Discovery plugin
    {
      name: 'Cafe du Nord',
      url: 'https://cafedunord.com/calendar/',
      category: 'music',
      useCheerio: false, // Puppeteer for dynamic Event Discovery plugin
      selectors: {
        container: '.tw-event-item, .tw-event, [class*="tw-event"], .event-item, .event',
        title: '.tw-event-title, .tw-event-name, h1, h2, h3, .title, [class*="title"]',
        date: '.tw-event-date, .tw-event-start-date, .date, [class*="date"]',
        time: '.tw-event-time, .tw-event-start-time, .time, [class*="time"]',
        description: '.tw-event-description, .tw-event-summary, .description, .desc, [class*="description"]',
        cost: '.tw-event-price, .tw-event-cost, .price, .cost, [class*="price"]',
        link: 'a[href]'
      }
    },
    
    // Roxie - Static site, use Cheerio
    {
      name: 'Roxie',
      url: 'https://roxie.com/calendar/',
      category: 'movies',
      useCheerio: true, // Cheerio for static
      selectors: {
        container: '.film-strip', // Roxie uses .film-strip for events
        title: '.film-strip__title h4 a',
        date: '.film-strip__date',
        time: '.film-strip__showtimes a',
        description: '.film-strip__description',
        cost: '.price, .cost, [class*="price"]',
        link: '.film-strip__title h4 a'
      }
    },
    
    // SF Rando - Static site, use Cheerio
    {
      name: 'SF Rando',
      url: 'https://sfrandonneurs.org/',
      category: 'biking',
      useCheerio: true, // Cheerio for static
      selectors: {
        container: 'tr.changerowcolor', // SF Rando uses table rows for events
        title: 'td:first-child', // First column contains event name
        date: 'td:nth-child(2)', // Second column contains date
        time: 'td:nth-child(3)', // Third column contains start time
        description: 'td:nth-child(5)', // Fifth column contains type/description
        cost: '.price, .cost, [class*="price"]',
        link: 'td:first-child a[href]' // Links in first column
      }
    },
    
    // Grizzly Peak Cyclists - Static site, use Cheerio
    {
      name: 'Grizzly Peak Cyclists',
      url: 'https://www.grizz.org/rides/',
      category: 'biking',
      useCheerio: true, // Cheerio for static
      selectors: {
        container: '.accordion-item', // Grizzly Peak uses accordion items for rides
        title: '.accordion-header i', // Title is in italic tag in header
        date: '.ridedate', // Date is in span with class ridedate
        time: '.accordion-header', // Time info is in header text
        description: '.collapse p', // Description is in paragraph tags in collapse section
        cost: '.price, .cost, [class*="price"]',
        link: '.accordion-header a[href]' // Links in header
      }
    },
    
    // City Arts - Already working, keep as is
    {
      name: 'City Arts',
      url: 'https://www.cityarts.net/events/',
      category: 'lectures',
      useCheerio: true,
      selectors: {
        container: '.event-item, .event, [class*="event"]',
        title: 'h1, h2, h3, .title, [class*="title"]',
        date: '.date, .time, [class*="date"]',
        time: '.time, [class*="time"]',
        description: '.description, .desc, [class*="description"]',
        cost: '.price, .cost, [class*="price"]',
        link: 'a[href]'
      }
    },
    
    // Green Apple Books - Static site, use Cheerio
    {
      name: 'Green Apple Books',
      url: 'https://greenapplebooks.com/events/calendar',
      category: 'museums',
      useCheerio: true, // Cheerio for static
      selectors: {
        container: '.event-item, .event, [class*="event"]',
        title: 'h1, h2, h3, .title, [class*="title"]',
        date: '.date, .time, [class*="date"]',
        time: '.time, [class*="time"]',
        description: '.description, .desc, [class*="description"]',
        cost: '.price, .cost, [class*="price"]',
        link: 'a[href]'
      }
    },
    
    // City Lights - Dynamic site, needs Puppeteer due to redirects
    {
      name: 'City Lights',
      url: 'https://citylights.com/events/',
      category: 'museums',
      useCheerio: false, // Puppeteer for dynamic/redirects
      selectors: {
        container: '.event-item, .event, [class*="event"]',
        title: 'h1, h2, h3, .title, [class*="title"]',
        date: '.date, .time, [class*="date"]',
        time: '.time, [class*="time"]',
        description: '.description, .desc, [class*="description"]',
        cost: '.price, .cost, [class*="price"]',
        link: 'a[href]'
      }
    }
  ];

  constructor() {
    // Venues are now configured directly in the venues array
  }

  public getVenueList() {
    return this.venues.map(venue => ({
      name: venue.name,
      category: venue.category,
      url: venue.url,
      useCheerio: venue.useCheerio,
      selectors: venue.selectors
    }));
  }

  public async scrapeAllVenues(): Promise<ScrapedEvent[]> {
    console.log('🚀 Starting to scrape all venues with hybrid approach...');
    
    try {
      const allEvents: ScrapedEvent[] = [];

      for (const venue of this.venues) {
        try {
          console.log(`📊 Scraping ${venue.name} (${venue.url}) - ${venue.useCheerio ? 'Cheerio' : 'Puppeteer'}`);
          
          let events: ScrapedEvent[];
          if (venue.useCheerio) {
            events = await this.scrapeVenueWithCheerio(venue);
          } else {
            if (!this.browser) {
              await this.initializeBrowser();
            }
            events = await this.scrapeVenueWithPuppeteer(venue);
          }
          
          console.log(`✅ ${venue.name}: Found ${events.length} events`);
          allEvents.push(...events);
        } catch (error) {
          console.error(`❌ Error scraping ${venue.name}:`, error);
        }
      }

      console.log(`🎉 Scraping complete! Total events: ${allEvents.length}`);
      return allEvents;
    } finally {
      if (this.browser) {
      await this.closeBrowser();
      }
    }
  }

  public async scrapeVenue(venueName: string): Promise<ScrapedEvent[]> {
    const venue = this.venues.find(v => v.name === venueName);
    if (!venue) {
      throw new Error(`Venue not found: ${venueName}`);
    }

    if (venue.useCheerio) {
      return this.scrapeVenueWithCheerio(venue);
    } else {
      if (!this.browser) {
        await this.initializeBrowser();
      }
      return this.scrapeVenueWithPuppeteer(venue);
    }
  }

  // Debug method to test individual venue scraping
  public async debugVenue(venueName: string): Promise<any> {
    const venue = this.venues.find(v => v.name === venueName);
    if (!venue) {
      throw new Error(`Venue not found: ${venueName}`);
    }

    if (!this.browser) {
      await this.initializeBrowser();
    }

    if (!this.browser) {
      throw new Error('Failed to initialize browser');
    }

    const page = await this.browser.newPage();
    
    try {
      await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
      await page.setViewport({ width: 1920, height: 1080 });
      
      console.log(`🔍 Debug: Navigating to ${venue.url}`);
      await page.goto(venue.url, { waitUntil: 'networkidle2', timeout: 30000 });
      await page.waitForTimeout(3000);
      
      // Get page info
      const title = await page.title();
      const url = page.url();
      
      // Try to find any elements that might be events
      const allElements = await page.$$('*');
      console.log(`🔍 Debug: Total elements on page: ${allElements.length}`);
      
      // Check for common event-related classes
      const eventClasses = await page.evaluate(() => {
        const elements = document.querySelectorAll('*');
        const classes = new Set<string>();
        elements.forEach(el => {
          const className = el.getAttribute('class');
          if (className && typeof className === 'string') {
            className.split(' ').forEach(cls => {
              if (cls.toLowerCase().includes('event') || 
                  cls.toLowerCase().includes('show') || 
                  cls.toLowerCase().includes('concert') ||
                  cls.toLowerCase().includes('calendar')) {
                classes.add(cls);
              }
            });
          }
        });
        return Array.from(classes);
      });
      
      // Check for headings
      const headings = await page.evaluate(() => {
        const h1s = document.querySelectorAll('h1');
        const h2s = document.querySelectorAll('h2');
        const h3s = document.querySelectorAll('h3');
        const h4s = document.querySelectorAll('h4');
        return {
          h1: Array.from(h1s).map(h => ({ text: h.textContent?.trim(), className: h.getAttribute('class') || '' })),
          h2: Array.from(h2s).map(h => ({ text: h.textContent?.trim(), className: h.getAttribute('class') || '' })),
          h3: Array.from(h3s).map(h => ({ text: h.textContent?.trim(), className: h.getAttribute('class') || '' })),
          h4: Array.from(h4s).map(h => ({ text: h.textContent?.trim(), className: h.getAttribute('class') || '' }))
        };
      });
      
      return {
        venue: venue.name,
        url: venue.url,
        pageTitle: title,
        currentUrl: url,
        eventClasses,
        headings,
        totalElements: allElements.length
      };
      
    } catch (error) {
      console.error(`❌ Debug error for ${venue.name}:`, error);
      throw error;
    } finally {
      await page.close();
    }
  }

  // Simple HTML inspector to help identify correct selectors
  public async inspectVenueHTML(venueName: string): Promise<any> {
    const venue = this.venues.find(v => v.name === venueName);
    if (!venue) {
      throw new Error(`Venue not found: ${venueName}`);
    }

    try {
      if (venue.useCheerio) {
        // Use Cheerio for static sites
        const response = await axios.get(venue.url);
        const $ = cheerio.load(response.data);
        
        // Look for common event-related elements
        const potentialEventElements = $('article, .event, .show, .calendar-event, .event-item, .post, [class*="event"], [class*="show"], [class*="calendar"]');
        
        const sampleElements: any[] = [];
        potentialEventElements.slice(0, 3).each((index, element) => {
          const $el = $(element);
          sampleElements.push({
            tagName: element.tagName,
            className: $el.attr('class') || '',
            id: $el.attr('id') || '',
            text: $el.text().substring(0, 200).trim(),
            html: $el.html()?.substring(0, 500) || ''
          });
        });

        return {
          venue: venue.name,
          url: venue.url,
          method: 'Cheerio',
          totalElements: potentialEventElements.length,
          sampleElements,
          pageTitle: $('title').text(),
          pageText: $('body').text().substring(0, 1000)
        };
      } else {
        // Use Puppeteer for dynamic sites
        if (!this.browser) {
          await this.initializeBrowser();
        }
        
        if (!this.browser) {
          throw new Error('Failed to initialize browser');
        }

        const page = await this.browser.newPage();
        
        try {
          await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
          await page.setViewport({ width: 1920, height: 1080 });
          
          console.log(`🔍 Inspecting: Navigating to ${venue.url}`);
          await page.goto(venue.url, { waitUntil: 'networkidle2', timeout: 30000 });
          await page.waitForTimeout(3000);
          
          // Get page info
          const title = await page.title();
          const url = page.url();
          
          // Look for potential event elements
          const potentialEventElements = await page.$$('article, .event, .show, .calendar-event, .event-item, .post, [class*="event"], [class*="show"], [class*="calendar"]');
          
          const sampleElements: any[] = [];
          for (let i = 0; i < Math.min(3, potentialEventElements.length); i++) {
            const element = potentialEventElements[i];
            const tagName = await element.evaluate(el => el.tagName);
            const className = await element.evaluate(el => el.getAttribute('class') || '');
            const id = await element.evaluate(el => el.getAttribute('id') || '');
            const text = await element.evaluate(el => el.textContent?.substring(0, 200).trim() || '');
            const html = await element.evaluate(el => el.outerHTML?.substring(0, 500) || '');
            
            sampleElements.push({ tagName, className, id, text, html });
          }
          
          return {
            venue: venue.name,
            url: venue.url,
            method: 'Puppeteer',
            totalElements: potentialEventElements.length,
            sampleElements,
            pageTitle: title,
            pageText: await page.evaluate(() => document.body.textContent?.substring(0, 1000) || '')
          };
        } finally {
          await page.close();
        }
      }
    } catch (error) {
      console.error(`Error inspecting ${venue.name}:`, error);
      throw error;
    }
  }

  private async scrapeVenueWithConfig(venue: VenueConfig): Promise<ScrapedEvent[]> {
    if (!this.browser && !venue.useCheerio) {
      throw new Error('Browser not initialized and Cheerio is not configured for this venue.');
    }

    if (venue.useCheerio) {
      return this.scrapeVenueWithCheerio(venue);
    } else {
      return this.scrapeVenueWithPuppeteer(venue);
    }
  }

  private async scrapeVenueWithCheerio(venue: VenueConfig): Promise<ScrapedEvent[]> {
    try {
      const response = await axios.get(venue.url);
      const $ = cheerio.load(response.data);
      const events: ScrapedEvent[] = [];

      $(venue.selectors.container).each((index, element) => {
        const event = this.extractEventFromCheerioElement($, element, venue);
        if (event && this.isValidEvent(event)) {
          events.push(event);
        }
      });

      console.log(`✅ Successfully extracted ${events.length} valid events from ${venue.name} (Cheerio)`);
      return events;
    } catch (error) {
      console.error(`❌ Error scraping ${venue.name} with Cheerio:`, error);
      throw error;
    }
  }

  private async scrapeVenueWithPuppeteer(venue: VenueConfig): Promise<ScrapedEvent[]> {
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
      
      // Wait for content to load - different strategies for different venues
      if (venue.name === 'The Chapel' || venue.name === 'The Independent' || venue.name === 'Ape Concerts') {
        // These venues use JavaScript to load content, wait longer
        await page.waitForTimeout(5000);
        console.log(`⏳ Waited 5 seconds for ${venue.name} JavaScript content to load`);
      } else if (venue.name === 'Cafe du Nord') {
        // Cafe du Nord uses Event Discovery plugin, wait for events to load
        await page.waitForTimeout(8000);
        console.log(`⏳ Waited 8 seconds for ${venue.name} Event Discovery plugin to load`);
        
        // Try to wait for specific Event Discovery elements
        try {
          await page.waitForSelector('.tw-event-item, .tw-event', { timeout: 10000 });
          console.log(`✅ Event Discovery elements found for ${venue.name}`);
        } catch (waitError) {
          console.log(`⚠️ Timeout waiting for Event Discovery elements for ${venue.name}`);
        }
      } else {
        // Static sites, shorter wait
        await page.waitForTimeout(3000);
        console.log(`⏳ Waited 3 seconds for ${venue.name} static content`);
      }
      
      // Get basic page information
      const pageTitle = await page.title();
      const currentUrl = page.url();
      console.log(`📄 Page title: ${pageTitle}`);
      console.log(`🔗 Current URL: ${currentUrl}`);
      
      // Try to find event containers using the configured selectors
      let eventElements: any[] = [];
      
      // Strategy 1: Use the configured container selector
      if (venue.selectors.container) {
        try {
          eventElements = await page.$$(venue.selectors.container);
          console.log(`🔍 Found ${eventElements.length} elements with selector: ${venue.selectors.container}`);
        } catch (selectorError) {
          console.log(`⚠️ Selector error for ${venue.name}:`, selectorError);
        }
      }
      
      // NO FALLBACKS - use only configured selectors
      
      if (eventElements.length === 0) {
        console.log(`⚠️ No potential event elements found for ${venue.name}`);
        console.log(`📄 Page title: ${pageTitle}`);
        console.log(`🔗 Current URL: ${currentUrl}`);
        
        // Try to get any text content from the page for debugging
        try {
          const pageText = await page.evaluate(() => document.body.textContent);
          console.log(`📝 Page text preview: ${pageText?.substring(0, 500)}...`);
        } catch (error) {
          console.log(`⚠️ Could not extract page text for ${venue.name}:`, error);
        }
        
        return [];
      }

      const events: ScrapedEvent[] = [];
      
      // Limit to first 15 elements to avoid overwhelming
      for (let i = 0; i < Math.min(eventElements.length, 15); i++) {
        try {
          const event = await this.extractEventFromElement(eventElements[i], venue);
          if (event && this.isValidEvent(event)) {
            events.push(event);
          }
        } catch (error) {
          console.error(`Error extracting event ${i} from ${venue.name}:`, error);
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

  private extractEventFromCheerioElement($: cheerio.CheerioAPI, element: any, venue: VenueConfig): ScrapedEvent | null {
    try {
      // Extract title with multiple strategies
      let title: string | null = null;
      
      // Strategy 1: Try configured title selector
      if (venue.selectors.title) {
        try {
          const titleElement = $(element).find(venue.selectors.title);
          title = titleElement.length > 0 ? titleElement.text().trim() : null;
        } catch (error) {
          console.log(`⚠️ Title selector failed for ${venue.name}:`, error);
        }
      }
      
      // NO FALLBACKS - title must come from configured selector
      
      if (!title || title.length < 3) {
        return null;
      }

      // Extract date with multiple strategies
      let dateText: string | null = null;
      
      // Strategy 1: Try configured date selector
      if (venue.selectors.date) {
        try {
          const dateElement = $(element).find(venue.selectors.date);
          dateText = dateElement.length > 0 ? dateElement.text().trim() : null;
        } catch (error) {
          console.log(`⚠️ Date selector failed for ${venue.name}:`, error);
        }
      }
      
      // NO FALLBACKS - date must come from configured selector
      if (!dateText) {
        return null; // No date, no event
      }

      const date = this.normalizeDate(dateText);
      
      // Extract time with multiple strategies
      let time: string | undefined;
      
      // Strategy 1: Try configured time selector
      if (venue.selectors.time) {
        try {
          const timeElement = $(element).find(venue.selectors.time);
          time = timeElement.length > 0 ? timeElement.text().trim() : undefined;
        } catch (error) {
          console.log(`⚠️ Time selector failed for ${venue.name}:`, error);
        }
      }
      
      // NO FALLBACKS - time must come from configured selector

      // Extract description with multiple strategies
      let description: string | undefined;
      
      // Strategy 1: Try configured description selector
      if (venue.selectors.description) {
        try {
          const descElement = $(element).find(venue.selectors.description);
          description = descElement.length > 0 ? descElement.text().trim() : undefined;
        } catch (error) {
          console.log(`⚠️ Description selector failed for ${venue.name}:`, error);
        }
      }
      
      // NO FALLBACKS - description must come from configured selector

      // Extract cost with multiple strategies
      let cost: string | undefined;
      
      // Strategy 1: Try configured cost selector
      if (venue.selectors.cost) {
        try {
          const costElement = $(element).find(venue.selectors.cost);
          cost = costElement.length > 0 ? costElement.text().trim() : undefined;
        } catch (error) {
          console.log(`⚠️ Cost selector failed for ${venue.name}:`, error);
        }
      }
      
      // NO FALLBACKS - cost must come from configured selector

      // Extract link with multiple strategies
      let url: string | undefined;
      
      // Strategy 1: Try configured link selector
      if (venue.selectors.link) {
        try {
          const linkElement = $(element).find(venue.selectors.link);
          url = linkElement.length > 0 ? linkElement.attr('href') : undefined;
        } catch (error) {
          console.log(`⚠️ Link selector failed for ${venue.name}:`, error);
        }
      }
      
      // NO FALLBACKS - link must come from configured selector
      
      // Make URL absolute if it's relative
      if (url && !url.startsWith('http')) {
        url = new URL(url, venue.url).href;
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
      console.error(`Error extracting event data from ${venue.name}:`, error);
      return null;
    }
  }

  private async extractEventFromElement(element: any, venue: VenueConfig): Promise<ScrapedEvent | null> {
    try {
      // Extract title with multiple strategies
      let title: string | null = null;
      
      // Strategy 1: Try configured title selector
      if (venue.selectors.title) {
        try {
      const titleElement = await element.$(venue.selectors.title);
          title = titleElement ? await titleElement.evaluate((el: Element) => el.textContent?.trim()) : null;
        } catch (error) {
          console.log(`⚠️ Title selector failed for ${venue.name}:`, error);
        }
      }
      
      // NO FALLBACKS - title must come from configured selector
      
      if (!title || title.length < 3) {
        return null;
      }

      // Extract date with multiple strategies
      let dateText: string | null = null;
      
      // Strategy 1: Try configured date selector
      if (venue.selectors.date) {
        try {
      const dateElement = await element.$(venue.selectors.date);
          dateText = dateElement ? await dateElement.evaluate((el: Element) => el.textContent?.trim()) : null;
        } catch (error) {
          console.log(`⚠️ Date selector failed for ${venue.name}:`, error);
        }
      }
      
      // NO FALLBACKS - date must come from configured selector
      if (!dateText) {
        return null; // No date, no event
      }

      const date = this.normalizeDate(dateText);
      
      // Extract time with multiple strategies
      let time: string | undefined;
      
      // Strategy 1: Try configured time selector
      if (venue.selectors.time) {
        try {
        const timeElement = await element.$(venue.selectors.time);
        time = timeElement ? await timeElement.evaluate((el: Element) => el.textContent?.trim()) : undefined;
        } catch (error) {
          console.log(`⚠️ Time selector failed for ${venue.name}:`, error);
        }
      }
      
      // Strategy 2: Look for time-like text in the element
      if (!time) {
        try {
          const elementText = await element.evaluate((el: Element) => el.textContent || '');
          const timePattern = /(\d{1,2}:\d{2}\s*(?:AM|PM|am|pm)?)/;
          const timeMatch = elementText.match(timePattern);
          if (timeMatch) {
            time = timeMatch[0];
          }
        } catch (error) {
          console.log(`⚠️ Time pattern matching failed for ${venue.name}:`, error);
        }
      }

      // Extract description with multiple strategies
      let description: string | undefined;
      
      // Strategy 1: Try configured description selector
      if (venue.selectors.description) {
        try {
        const descElement = await element.$(venue.selectors.description);
        description = descElement ? await descElement.evaluate((el: Element) => el.textContent?.trim()) : undefined;
        } catch (error) {
          console.log(`⚠️ Description selector failed for ${venue.name}:`, error);
        }
      }
      
      // Strategy 2: Look for paragraph text
      if (!description) {
        try {
          const pElement = await element.$('p');
          description = pElement ? await pElement.evaluate((el: Element) => el.textContent?.trim()) : undefined;
        } catch (error) {
          // Continue without description
        }
      }

      // Extract cost with multiple strategies
      let cost: string | undefined;
      
      // Strategy 1: Try configured cost selector
      if (venue.selectors.cost) {
        try {
        const costElement = await element.$(venue.selectors.cost);
        cost = costElement ? await costElement.evaluate((el: Element) => el.textContent?.trim()) : undefined;
        } catch (error) {
          console.log(`⚠️ Cost selector failed for ${venue.name}:`, error);
        }
      }
      
      // Strategy 2: Look for price-like text
      if (!cost) {
        try {
          const elementText = await element.evaluate((el: Element) => el.textContent || '');
          const pricePattern = /(\$\d+(?:\.\d{2})?)|(Free|free|FREE)|(\d+(?:\.\d{2})?\s*(?:USD|dollars?))/;
          const priceMatch = elementText.match(pricePattern);
          if (priceMatch) {
            cost = priceMatch[0];
          }
        } catch (error) {
          // Continue without cost
        }
      }

      // Extract link with multiple strategies
      let url: string | undefined;
      
      // Strategy 1: Try configured link selector
      if (venue.selectors.link) {
        try {
        const linkElement = await element.$(venue.selectors.link);
        url = linkElement ? await linkElement.evaluate((el: Element) => el.getAttribute('href')) : undefined;
        } catch (error) {
          console.log(`⚠️ Link selector failed for ${venue.name}:`, error);
        }
      }
      
      // Strategy 2: Look for any link in the element
      if (!url) {
        try {
          const linkElement = await element.$('a[href]');
          url = linkElement ? await linkElement.evaluate((el: Element) => el.getAttribute('href')) : undefined;
        } catch (error) {
          // Continue without link
        }
      }
      
      // Make URL absolute if it's relative
      if (url && !url.startsWith('http')) {
        url = new URL(url, venue.url).href;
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
      console.error(`Error extracting event data from ${venue.name}:`, error);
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
