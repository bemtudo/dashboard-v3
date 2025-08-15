import { Event } from '../types/Event';

class EventScraper {
  // Version: 2024-01-15 - Fixed date parsing and improved venue parsing
  private websites: { [key: string]: { url: string; category: string; venue: string }[] } = {};

  constructor() {
    // Initialize with placeholder structure - real websites will be added when provided
    this.websites = {
      museums: [],
      music: [],
      cycling: [],
      comedy: [],
      food: [],
      tech: []
    };
  }

  async scrapeAllSources(): Promise<Omit<Event, 'id' | 'scrapedAt'>[]> {
    const allEvents: Omit<Event, 'id' | 'scrapedAt'>[] = [];
    
    console.log(`🚀 Calling backend API to scrape real events from ${Object.values(this.websites).flat().length} venues...`);
    
    try {
      // Call the backend API to get real events
      const response = await fetch('http://localhost:3001/api/scrape', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        throw new Error(`Backend API error: ${response.status} ${response.statusText}`);
      }
      
      const data = await response.json();
      
      // Backend returns { events: [...], count: 399 }
      if (data.events && Array.isArray(data.events)) {
        console.log(`✅ Backend successfully scraped ${data.events.length} real events (total count: ${data.count})`);
        
        // Convert backend events to frontend format
        const convertedEvents = data.events.map((event: any) => ({
          title: event.title,
          date: event.date,
          time: event.time,
          location: event.location,
          cost: event.cost,
          url: event.url,
          source: event.source,
          venue: event.venue,
          description: event.description,
          category: event.category
        }));
        
        console.log(`🔄 Converted ${convertedEvents.length} events to frontend format`);
        return convertedEvents;
      } else {
        throw new Error(`Backend scraping failed: No events array in response`);
      }
      
    } catch (error) {
      console.error(`❌ Error calling backend API:`, error);
      
      // Fallback: return empty array if backend is not available
      console.log(`⚠️ Backend not available, returning empty events array`);
      return [];
    }
  }

  // Method to add website sources
  addWebsiteSource(category: string, venue: string, url: string) {
    if (!this.websites[category]) {
      this.websites[category] = [];
    }
    this.websites[category].push({ url, category, venue });
  }



  // Method to generate sample events for development/testing
  generateSampleEvents(): Omit<Event, 'id' | 'scrapedAt'>[] {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const weekend = new Date(today);
    weekend.setDate(weekend.getDate() + (6 - today.getDay())); // Next Saturday
    
    const sampleEvents: Omit<Event, 'id' | 'scrapedAt'>[] = [
      // Music events
      {
        title: "Local Band Night",
        date: today.toISOString().split('T')[0],
        time: "8:00 PM",
        location: "The Independent",
        cost: "$25",
        url: "https://www.theindependentsf.com/",
        source: "The Independent",
        venue: "The Independent",
        description: "An evening of local indie bands",
        category: "music"
      },
      {
        title: "Jazz Ensemble",
        date: tomorrow.toISOString().split('T')[0],
        time: "7:30 PM",
        location: "Cafe du Nord",
        cost: "$20",
        url: "https://cafedunord.com/",
        source: "Cafe du Nord",
        venue: "Cafe du Nord",
        description: "Smooth jazz in an intimate setting",
        category: "music"
      },
      {
        title: "Rock Showcase",
        date: weekend.toISOString().split('T')[0],
        time: "9:00 PM",
        location: "The Chapel",
        cost: "$30",
        url: "https://thechapelsf.com/music/",
        source: "The Chapel",
        venue: "The Chapel",
        description: "High-energy rock bands",
        category: "music"
      },
      
      // Cycling events
      {
        title: "Morning Group Ride",
        date: tomorrow.toISOString().split('T')[0],
        time: "7:00 AM",
        location: "SF Rando",
        cost: "Free",
        url: "https://sfrandonneurs.org/",
        source: "SF Rando",
        venue: "SF Rando",
        description: "Casual group ride through the city",
        category: "cycling"
      },
      {
        title: "Weekend Century Ride",
        date: weekend.toISOString().split('T')[0],
        time: "6:00 AM",
        location: "Grizzly Peak Cyclists",
        cost: "Free",
        url: "https://www.grizz.org/rides/",
        source: "Grizzly Peak Cyclists",
        venue: "Grizzly Peak Cyclists",
        description: "100-mile scenic route through the hills",
        category: "cycling"
      },
      
      // Bookstore events
      {
        title: "Author Reading: New Fiction",
        date: today.toISOString().split('T')[0],
        time: "6:00 PM",
        location: "Green Apple Books",
        cost: "Free",
        url: "https://greenapplebooks.com/events/calendar",
        source: "Green Apple Books",
        venue: "Green Apple Books",
        description: "Meet the author and hear excerpts from their latest novel",
        category: "museums"
      },
      {
        title: "Poetry Night",
        date: tomorrow.toISOString().split('T')[0],
        time: "7:00 PM",
        location: "City Lights",
        cost: "Free",
        url: "https://citylights.com/events/",
        source: "City Lights",
        venue: "City Lights",
        description: "Open mic poetry night featuring local poets",
        category: "museums"
      }
    ];
    
    return sampleEvents;
  }

  // Method to scrape a specific website
  private async scrapeWebsite(url: string, venue: string, category: string): Promise<Omit<Event, 'id' | 'scrapedAt'>[]> {
    try {
      // Use a CORS proxy for development (in production, you'd use a backend service)
      const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`;
      
      const response = await fetch(proxyUrl);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      const html = data.contents;
      
      // Parse events based on venue type
      if (category === 'museums' && venue.includes('Green Apple')) {
        return this.parseGreenAppleBooks(html, venue, category);
      } else if (category === 'museums' && venue.includes('City Lights')) {
        return this.parseCityLights(html, venue, category);
      } else if (category === 'music') {
        return this.parseMusicVenue(html, venue, category);
      } else if (category === 'cycling') {
        return this.parseCyclingVenue(html, venue, category);
      }
      
      // Default parsing for unknown venues
      return this.parseGenericVenue(html, venue, category);
      
    } catch (error) {
      console.error(`Error scraping ${url}:`, error);
      return [];
    }
  }

  // Parse Green Apple Books events
  private parseGreenAppleBooks(html: string, venue: string, category: string): Omit<Event, 'id' | 'scrapedAt'>[] {
    const events: Omit<Event, 'id' | 'scrapedAt'>[] = [];
    
    try {
      console.log('Parsing Green Apple Books HTML...');
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');
      
      // First, let's log what we're working with to understand the structure
      console.log('HTML content length:', html.length);
      console.log('Document title:', doc.title);
      
      // Look for common event patterns - we'll need to inspect the actual HTML
      // Try multiple selectors to find events
      const possibleSelectors = [
        '.event', '.calendar-event', '.event-item', '.event-entry',
        '[class*="event"]', '[class*="calendar"]', '[class*="entry"]',
        'article', '.post', '.item', '.entry'
      ];
      
      let eventElements: NodeListOf<Element> | null = null;
      let usedSelector = '';
      
      // Try each selector until we find elements
      for (const selector of possibleSelectors) {
        const elements = doc.querySelectorAll(selector);
        if (elements.length > 0) {
          eventElements = elements;
          usedSelector = selector;
          console.log(`Found ${elements.length} elements using selector: ${selector}`);
          break;
        }
      }
      
      if (!eventElements || eventElements.length === 0) {
        console.log('No event elements found with standard selectors, trying generic approach...');
        // Fallback: look for any elements that might contain event info
        const allElements = doc.querySelectorAll('div, article, section');
        const potentialEvents = Array.from(allElements).filter(el => {
          const text = el.textContent || '';
          return text.includes('PM') || text.includes('AM') || 
                 text.includes('Event') || text.includes('Reading') ||
                 text.includes('Author') || text.includes('Book');
        });
        
        if (potentialEvents.length > 0) {
          console.log(`Found ${potentialEvents.length} potential event elements`);
          eventElements = potentialEvents as any;
        }
      }
      
      if (eventElements && eventElements.length > 0) {
        eventElements.forEach((element, index) => {
          try {
            // Extract event information with multiple fallback selectors
            const titleSelectors = ['h1', 'h2', 'h3', '.title', '.event-title', '.entry-title', 'strong', 'b'];
            let title = '';
            for (const selector of titleSelectors) {
              const titleElement = element.querySelector(selector);
              if (titleElement?.textContent?.trim()) {
                title = titleElement.textContent.trim();
                break;
              }
            }
            
            // If no title found, try to extract from the element itself
            if (!title) {
              const elementText = element.textContent || '';
              const lines = elementText.split('\n').map(line => line.trim()).filter(line => line.length > 0);
              title = lines[0] || `Event ${index + 1}`;
            }
            
            // Look for date patterns
            const dateSelectors = ['.date', '.event-date', 'time', '[class*="date"]', '.time', '.event-time'];
            let dateText = '';
            let time = '';
            
            for (const selector of dateSelectors) {
              const dateElement = element.querySelector(selector);
              if (dateElement?.textContent?.trim()) {
                const text = dateElement.textContent.trim();
                if (text.includes('PM') || text.includes('AM')) {
                  time = text;
                } else if (text.includes('/') || text.includes('-') || text.includes(' ')) {
                  dateText = text;
                }
              }
            }
            
            // If no structured date found, try to extract from text
            if (!dateText) {
              const elementText = element.textContent || '';
              const datePatterns = [
                /\d{1,2}\/\d{1,2}\/\d{2,4}/g,  // MM/DD/YYYY
                /\d{1,2}-\d{1,2}-\d{2,4}/g,    // MM-DD-YYYY
                /[A-Za-z]+ \d{1,2},? \d{4}/g,  // Month Day, Year
                /\d{1,2}:\d{2} [AP]M/g         // Time patterns
              ];
              
              for (const pattern of datePatterns) {
                const matches = elementText.match(pattern);
                if (matches) {
                  if (matches[0].includes(':')) {
                    time = matches[0];
                  } else {
                    dateText = matches[0];
                  }
                }
              }
            }
            
            // Normalize the date
            const date = dateText ? this.normalizeDate(dateText) : new Date().toISOString().split('T')[0];
            
            // Extract description
            const descriptionSelectors = ['.description', '.event-description', 'p', '.excerpt', '.summary'];
            let description = '';
            for (const selector of descriptionSelectors) {
              const descElement = element.querySelector(selector);
              if (descElement?.textContent?.trim()) {
                description = descElement.textContent.trim();
                break;
              }
            }
            
            // Extract URL
            const urlElement = element.querySelector('a[href]');
            const url = urlElement?.getAttribute('href');
            
            // Only add events with at least a title
            if (title && title.length > 3 && !title.includes('Event ')) {
              events.push({
                title,
                date,
                time,
                location: venue,
                cost: 'Free', // Most bookstore events are free
                url: url ? new URL(url, 'https://greenapplebooks.com').href : undefined,
                source: venue,
                venue,
                description,
                category
              });
            }
          } catch (error) {
            console.error('Error parsing individual event:', error);
          }
        });
      }
      
      console.log(`Successfully parsed ${events.length} events from ${venue}`);
      console.log('Sample events:', events.slice(0, 2)); // Log first 2 events for debugging
      
    } catch (error) {
      console.error(`Error parsing ${venue} HTML:`, error);
    }
    
    return events;
  }

  // Parse City Lights events
  private parseCityLights(html: string, venue: string, category: string): Omit<Event, 'id' | 'scrapedAt'>[] {
    const events: Omit<Event, 'id' | 'scrapedAt'>[] = [];
    
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');
      
      console.log(`Parsing City Lights HTML...`);
      console.log(`HTML content length: ${html.length}`);
      console.log(`Document title: ${doc.title}`);
      
      // Try multiple selector strategies for City Lights
      const selectors = [
        '.event, .calendar-event, [class*="event"], [class*="calendar"]',
        '.post, .entry, .item, [class*="post"], [class*="entry"]',
        'article, .article, [class*="article"]',
        '.content, .main-content, [class*="content"]',
        'h1, h2, h3, h4, h5, h6' // Fallback to headings
      ];
      
      let eventElements: NodeListOf<Element> | null = null;
      let usedSelector = '';
      
      for (const selector of selectors) {
        eventElements = doc.querySelectorAll(selector);
        if (eventElements.length > 0) {
          usedSelector = selector;
          break;
        }
      }
      
      if (!eventElements || eventElements.length === 0) {
        console.log(`No event elements found with any selector for ${venue}`);
        return events;
      }
      
      console.log(`Found ${eventElements.length} elements using selector: ${usedSelector}`);
      
      eventElements.forEach((element, index) => {
        try {
          // Try multiple title selectors
          const titleSelectors = ['h1', 'h2', 'h3', '.title', '.event-title', '.post-title', '.entry-title'];
          let title = '';
          let titleElement: Element | null = null;
          
          for (const titleSelector of titleSelectors) {
            titleElement = element.querySelector(titleSelector);
            if (titleElement && titleElement.textContent?.trim()) {
              title = titleElement.textContent.trim();
              break;
            }
          }
          
          // If no title found, try to get text from the element itself
          if (!title) {
            title = element.textContent?.trim() || `Event ${index + 1}`;
            // Clean up the title if it's too long
            if (title.length > 100) {
              title = title.substring(0, 100) + '...';
            }
          }
          
          // Try multiple date selectors
          const dateSelectors = ['.date', '.event-date', 'time', '[class*="date"]', '[class*="time"]'];
          let dateText = '';
          
          for (const dateSelector of dateSelectors) {
            const dateElement = element.querySelector(dateSelector);
            if (dateElement && dateElement.textContent?.trim()) {
              dateText = dateElement.textContent.trim();
              break;
            }
          }
          
          // If no date found, try to extract from the title or element text
          if (!dateText) {
            const fullText = element.textContent || '';
            // Look for common date patterns in the text
            const datePatterns = [
              /\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{4}\b/i,
              /\b\d{1,2}\/\d{1,2}\/\d{4}\b/,
              /\b\d{4}-\d{1,2}-\d{1,2}\b/
            ];
            
            for (const pattern of datePatterns) {
              const match = fullText.match(pattern);
              if (match) {
                dateText = match[0];
                break;
              }
            }
          }
          
          const date = this.normalizeDate(dateText);
          
          // Try multiple time selectors
          const timeSelectors = ['.time', '.event-time', '[class*="time"]'];
          let time = '';
          
          for (const timeSelector of timeSelectors) {
            const timeElement = element.querySelector(timeSelector);
            if (timeElement && timeElement.textContent?.trim()) {
              time = timeElement.textContent.trim();
              break;
            }
          }
          
          // Try multiple description selectors
          const descriptionSelectors = ['.description', '.event-description', 'p', '[class*="description"]'];
          let description = '';
          
          for (const descriptionSelector of descriptionSelectors) {
            const descriptionElement = element.querySelector(descriptionSelector);
            if (descriptionElement && descriptionElement.textContent?.trim()) {
              description = descriptionElement.textContent.trim();
              break;
            }
          }
          
          const urlElement = element.querySelector('a[href]');
          const url = urlElement?.getAttribute('href');
          
          if (title && date && title !== 'Event 1' && title.length > 3) {
            events.push({
              title,
              date,
              time,
              location: venue,
              cost: 'Free',
              url: url ? new URL(url, 'https://citylights.com').href : undefined,
              source: venue,
              venue,
              description,
              category
            });
          }
        } catch (error) {
          console.error('Error parsing individual event:', error);
        }
      });
      
      console.log(`Parsed ${events.length} events from ${venue}`);
    } catch (error) {
      console.error(`Error parsing ${venue} HTML:`, error);
    }
    
    return events;
  }

  // Parse music venue events
  private parseMusicVenue(html: string, venue: string, category: string): Omit<Event, 'id' | 'scrapedAt'>[] {
    const events: Omit<Event, 'id' | 'scrapedAt'>[] = [];
    
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');
      
      console.log(`Parsing ${venue} HTML for music events...`);
      console.log(`HTML content length: ${html.length}`);
      console.log(`Document title: ${doc.title}`);
      
      // Use more specific selectors to avoid false positives
      const selectors = [
        '.event:not(.nav):not(.menu):not(.footer)',
        '.show:not(.nav):not(.menu):not(.footer)',
        '.concert:not(.nav):not(.menu):not(.footer)',
        '.calendar-event:not(.nav):not(.menu):not(.footer)',
        'article.event',
        'article.show',
        'article.concert',
        '.event-item',
        '.show-item',
        '.concert-item'
      ];
      
      let eventElements: NodeListOf<Element> | null = null;
      let usedSelector = '';
      
      for (const selector of selectors) {
        eventElements = doc.querySelectorAll(selector);
        if (eventElements.length > 0 && eventElements.length < 100) { // Sanity check: not too many elements
          usedSelector = selector;
          break;
        }
      }
      
      if (!eventElements || eventElements.length === 0) {
        console.log(`No event elements found with specific selectors for ${venue}`);
        return events;
      }
      
      if (eventElements.length > 100) {
        console.log(`Too many elements found (${eventElements.length}), likely false positives. Skipping ${venue}`);
        return events;
      }
      
      console.log(`Found ${eventElements.length} potential event elements using selector: ${usedSelector}`);
      
      eventElements.forEach((element, index) => {
        try {
          // More specific title selectors
          const titleSelectors = [
            '.event-title', '.show-title', '.concert-title', '.artist-name',
            'h1', 'h2', 'h3', '.title'
          ];
          let title = '';
          
          for (const titleSelector of titleSelectors) {
            const titleElement = element.querySelector(titleSelector);
            if (titleElement && titleElement.textContent?.trim()) {
              title = titleElement.textContent.trim();
              break;
            }
          }
          
          // If no title found, skip this element
          if (!title || title.length < 3) {
            return;
          }
          
          // More specific date selectors
          const dateSelectors = ['.event-date', '.show-date', '.concert-date', '.date', 'time'];
          let dateText = '';
          
          for (const dateSelector of dateSelectors) {
            const dateElement = element.querySelector(dateSelector);
            if (dateElement && dateElement.textContent?.trim()) {
              dateText = dateElement.textContent.trim();
              break;
            }
          }
          
          // If no date found, skip this element
          if (!dateText) {
            return;
          }
          
          const date = this.normalizeDate(dateText);
          
          // Validate that this looks like a real event
          if (!this.isValidEvent(title, dateText, element)) {
            return;
          }
          
          const timeElement = element.querySelector('.time, .event-time, .show-time');
          const time = timeElement?.textContent?.trim();
          
          const descriptionElement = element.querySelector('.description, .event-description, .show-description');
          const description = descriptionElement?.textContent?.trim();
          
          const costElement = element.querySelector('.price, .cost, .ticket-price');
          const cost = costElement?.textContent?.trim() || 'TBD';
          
          const urlElement = element.querySelector('a[href]');
          const url = urlElement?.getAttribute('href');
          
          // Additional validation
          if (title && date && title.length > 3 && !title.includes('Navigation') && !title.includes('Menu')) {
            events.push({
              title,
              date,
              time,
              location: venue,
              cost,
              url: url ? new URL(url, 'https://example.com').href : undefined,
              source: venue,
              venue,
              description,
              category
            });
          }
        } catch (error) {
          console.error('Error parsing individual event:', error);
        }
      });
      
      console.log(`Parsed ${events.length} valid events from ${venue}`);
    } catch (error) {
      console.error(`Error parsing ${venue} HTML:`, error);
    }
    
    return events;
  }

  // Parse cycling venue events
  private parseCyclingVenue(html: string, venue: string, category: string): Omit<Event, 'id' | 'scrapedAt'>[] {
    const events: Omit<Event, 'id' | 'scrapedAt'>[] = [];
    
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');
      
      // Use more specific selectors to avoid false positives
      const selectors = [
        '.ride:not(.nav):not(.menu):not(.footer)',
        '.event-ride:not(.nav):not(.menu):not(.footer)',
        'article.ride',
        '.ride-item'
      ];
      
      let eventElements: NodeListOf<Element> | null = null;
      let usedSelector = '';
      
      for (const selector of selectors) {
        eventElements = doc.querySelectorAll(selector);
        if (eventElements.length > 0 && eventElements.length < 50) { // Stricter limit for cycling events
          usedSelector = selector;
          break;
        }
      }
      
      if (!eventElements || eventElements.length === 0) {
        console.log(`No ride elements found with specific selectors for ${venue}`);
        return events;
      }
      
      if (eventElements.length > 50) {
        console.log(`Too many elements found (${eventElements.length}), likely false positives. Skipping ${venue}`);
        return events;
      }
      
      console.log(`Found ${eventElements.length} potential ride elements using selector: ${usedSelector}`);
      
      eventElements.forEach((element, index) => {
        try {
          const titleElement = element.querySelector('h1, h2, h3, .title, .event-title, .ride-title');
          const title = titleElement?.textContent?.trim() || `Ride ${index + 1}`;
          
          const dateElement = element.querySelector('.date, .event-date, time');
          const dateText = dateElement?.textContent?.trim() || '';
          
          // Validate that this looks like a real event
          if (!this.isValidEvent(title, dateText, element)) {
            return;
          }
          
          const date = this.normalizeDate(dateText);
          
          const timeElement = element.querySelector('.time, .event-time');
          const time = timeElement?.textContent?.trim();
          
          const descriptionElement = element.querySelector('.description, .event-description');
          const description = descriptionElement?.textContent?.trim();
          
          const urlElement = element.querySelector('a[href]');
          const url = urlElement?.getAttribute('href');
          
          // Additional validation
          if (title && date && title.length > 3 && !title.includes('Navigation') && !title.includes('Menu')) {
            events.push({
              title,
              date,
              time,
              location: venue,
              cost: 'Free', // Most cycling events are free
              url: url ? new URL(url, 'https://example.com').href : undefined,
              source: venue,
              venue,
              description,
              category
            });
          }
        } catch (error) {
          console.error('Error parsing individual event:', error);
        }
      });
      
      console.log(`Parsed ${events.length} valid events from ${venue}`);
    } catch (error) {
      console.error(`Error parsing ${venue} HTML:`, error);
    }
    
    return events;
  }

  // Generic venue parser as fallback
  private parseGenericVenue(html: string, venue: string, category: string): Omit<Event, 'id' | 'scrapedAt'>[] {
    const events: Omit<Event, 'id' | 'scrapedAt'>[] = [];
    
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');
      
      console.log(`Parsing ${venue} HTML using generic parser...`);
      console.log(`HTML content length: ${html.length}`);
      console.log(`Document title: ${doc.title}`);
      
      // Use more specific selectors to avoid false positives
      const selectors = [
        '.event:not(.nav):not(.menu):not(.footer)',
        '.calendar-event:not(.nav):not(.menu):not(.footer)',
        'article.event',
        '.event-item',
        '.calendar-item'
      ];
      
      let eventElements: NodeListOf<Element> | null = null;
      let usedSelector = '';
      
      for (const selector of selectors) {
        eventElements = doc.querySelectorAll(selector);
        if (eventElements.length > 0 && eventElements.length < 50) { // Stricter limit for generic parser
          usedSelector = selector;
          break;
        }
      }
      
      if (!eventElements || eventElements.length === 0) {
        console.log(`No event elements found with specific selectors for ${venue}`);
        return events;
      }
      
      if (eventElements.length > 50) {
        console.log(`Too many elements found (${eventElements.length}), likely false positives. Skipping ${venue}`);
        return events;
      }
      
      console.log(`Found ${eventElements.length} potential event elements using selector: ${usedSelector}`);
      
      eventElements.forEach((element, index) => {
        try {
          const titleElement = element.querySelector('h1, h2, h3, .title, .event-title');
          const title = titleElement?.textContent?.trim() || `Event ${index + 1}`;
          
          const dateElement = element.querySelector('.date, .event-date, time');
          const dateText = dateElement?.textContent?.trim() || '';
          
          // Validate that this looks like a real event
          if (!this.isValidEvent(title, dateText, element)) {
            return;
          }
          
          const date = this.normalizeDate(dateText);
          
          if (title && date && title !== 'Event 1' && title.length > 3) {
            events.push({
              title,
              date,
              location: venue,
              source: venue,
              venue,
              category
            });
          }
        } catch (error) {
          console.error('Error parsing individual event:', error);
        }
      });
      
      console.log(`Parsed ${events.length} valid events from ${venue} using generic parser`);
    } catch (error) {
      console.error(`Error parsing ${venue} HTML:`, error);
    }
    
    return events;
  }

  // Utility method to normalize dates - Updated to handle edge cases gracefully
  private normalizeDate(dateString: string): string {
    try {
      // Skip empty or whitespace-only strings
      if (!dateString || dateString.trim() === '') {
        return new Date().toISOString().split('T')[0];
      }
      
      // Clean the date string
      const cleanDateString = dateString.trim().replace(/\s+/g, ' ');
      
      // Handle various date formats
      let date: Date;
      
      // Try to parse common date formats
      if (cleanDateString.includes('T')) {
        // ISO format
        date = new Date(cleanDateString);
      } else if (cleanDateString.includes('/')) {
        // MM/DD/YYYY or MM/DD/YY format
        date = new Date(cleanDateString);
      } else if (cleanDateString.includes('-')) {
        // YYYY-MM-DD format
        date = new Date(cleanDateString);
      } else if (cleanDateString.includes(' ')) {
        // "Month Day, Year" format
        date = new Date(cleanDateString);
      } else if (cleanDateString.match(/^\d{1,2}$/)) {
        // Just a day number - assume current month/year
        const today = new Date();
        date = new Date(today.getFullYear(), today.getMonth(), parseInt(cleanDateString));
      } else if (cleanDateString.match(/^\d{4}$/)) {
        // Just a year - assume January 1st
        date = new Date(parseInt(cleanDateString), 0, 1);
      } else {
        // Try direct parsing
        date = new Date(cleanDateString);
      }
      
      // Check if date is valid
      if (isNaN(date.getTime())) {
        // Try to extract date from common text patterns
        const monthPattern = /(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i;
        const monthMatch = cleanDateString.match(monthPattern);
        if (monthMatch) {
          const monthNames = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
          const monthIndex = monthNames.indexOf(monthMatch[0].toLowerCase());
          const currentYear = new Date().getFullYear();
          date = new Date(currentYear, monthIndex, 1);
          
          if (!isNaN(date.getTime())) {
            return date.toISOString().split('T')[0];
          }
        }
        
        // If all else fails, return today's date
        return new Date().toISOString().split('T')[0];
      }
      
      return date.toISOString().split('T')[0]; // Return YYYY-MM-DD format
    } catch (error) {
      // Silently return today's date as fallback instead of logging errors
      return new Date().toISOString().split('T')[0];
    }
  }

  // Utility method to validate if an element looks like a real event
  private isValidEvent(title: string, dateText: string, element: Element): boolean {
    // Skip navigation, menu, and footer elements
    const parentElement = element.closest('.nav, .menu, .footer, .sidebar, .header');
    if (parentElement) {
      return false;
    }
    
    // Skip elements with navigation-related text
    const elementText = element.textContent?.toLowerCase() || '';
    const navigationKeywords = ['home', 'about', 'contact', 'login', 'sign up', 'search', 'menu', 'navigation'];
    if (navigationKeywords.some(keyword => elementText.includes(keyword))) {
      return false;
    }
    
    // Skip elements that are too short or too long
    if (title.length < 3 || title.length > 200) {
      return false;
    }
    
    // Skip generic titles
    const genericTitles = ['event', 'show', 'concert', 'click here', 'read more', 'learn more'];
    if (genericTitles.some(generic => title.toLowerCase().includes(generic))) {
      return false;
    }
    
    // Validate date text looks like a real date
    if (!dateText || dateText.length < 5) {
      return false;
    }
    
    // Skip if the element contains mostly links or navigation
    const links = element.querySelectorAll('a');
    if (links.length > 3) {
      return false;
    }
    
    return true;
  }

  // Utility method to extract cost information
  private extractCost(text: string): string | undefined {
    const costPatterns = [
      /\$\d+(?:\.\d{2})?/g,
      /free/gi,
      /donation/gi,
      /\d+\s*dollars?/gi
    ];

    for (const pattern of costPatterns) {
      const match = text.match(pattern);
      if (match) {
        return match[0];
      }
    }

    return undefined;
  }
}

export default new EventScraper();
