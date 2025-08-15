import React, { useState, useEffect } from 'react';
import { RefreshCw, Sun, Moon, ArrowLeft, ArrowRight } from 'lucide-react';
import EventStorage from './utils/EventStorage';
import eventScraper from './utils/EventScraper';
import EventTicker from './components/EventTicker';
import VenueNode from './components/VenueNode';
import { Event, Venue, Category } from './types/Event';

function App() {
  const [events, setEvents] = useState<Event[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const [scrollPosition, setScrollPosition] = useState(0);


  useEffect(() => {
    loadEvents();
    // Check for saved theme preference
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme) {
      setIsDarkMode(savedTheme === 'dark');
    }
    
    // Initialize real venue sources
    initializeVenueSources();
  }, []);

  useEffect(() => {
    // Add keyboard navigation for horizontal scrolling
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        scrollLeft();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        scrollRight();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const initializeVenueSources = () => {
    // These are just for reference - actual scraping happens on backend
    // Music venues
    eventScraper.addWebsiteSource('music', 'The Independent', 'https://www.theindependentsf.com/');
    eventScraper.addWebsiteSource('music', 'The Chapel', 'https://thechapelsf.com/music/');
    eventScraper.addWebsiteSource('music', 'The Knockout', 'https://theknockoutsf.com/');
    eventScraper.addWebsiteSource('music', 'Brick and Mortar', 'https://www.brickandmortarmusic.com/calendar/');
    eventScraper.addWebsiteSource('music', 'APE Concerts', 'https://apeconcerts.com/');
    eventScraper.addWebsiteSource('music', 'Cafe du Nord', 'https://cafedunord.com/calendar/');
    
    // Biking venues
    eventScraper.addWebsiteSource('biking', 'SF Rando', 'https://sfrandonneurs.org/');
    eventScraper.addWebsiteSource('biking', 'Grizzly Peak Cyclists', 'https://www.grizz.org/rides/');
    
    // Movies venue
    eventScraper.addWebsiteSource('movies', 'Roxie', 'https://roxie.com/calendar/');
    
    // Museums venues
    eventScraper.addWebsiteSource('museums', 'Green Apple Books', 'https://greenapplebooks.com/events/calendar');
    eventScraper.addWebsiteSource('museums', 'City Lights', 'https://citylights.com/events/');
    
    // Lectures venue
    eventScraper.addWebsiteSource('lectures', 'City Arts', 'https://www.cityarts.net/events/');
    
    // TODO: Add Strava API integration for group rides
  };

  const loadEvents = async () => {
    try {
      console.log('📥 Loading events from storage...');
      const storedEvents = await EventStorage.getAllEvents();
      console.log(`📊 Loaded ${storedEvents.length} events from storage`);
      
              if (storedEvents.length === 0) {
          console.log('⚠️ No events in storage, attempting to scrape from backend...');
          // If no events in storage, try to scrape from backend
          const newEvents = await eventScraper.scrapeAllSources();
          console.log(`🌐 Scraped ${newEvents.length} events from backend`);
          
          if (newEvents.length > 0) {
            console.log('💾 Storing scraped events...');
            for (const event of newEvents) {
              try {
                await EventStorage.addEvent(event);
                console.log(`✅ Stored: ${event.title}`);
              } catch (error) {
                console.error(`❌ Error storing event ${event.title}:`, error);
              }
            }
            
            // Reload events from storage
            const reloadedEvents = await EventStorage.getAllEvents();
            console.log(`🔄 Reloaded ${reloadedEvents.length} events from storage`);
            setEvents(reloadedEvents);
            organizeEventsByCategory(reloadedEvents);
          } else {
            console.log('⚠️ No events scraped from backend');
            setEvents([]);
            organizeEventsByCategory([]);
          }
        } else {
          setEvents(storedEvents);
          console.log('🔄 Organizing events by category...');
          organizeEventsByCategory(storedEvents);
          console.log('✅ Events organized');
        }
    } catch (error) {
      console.error('❌ Error loading events:', error);
      
      // If it's a version error, clear the database and try again
      if (error instanceof Error && error.message.includes('VersionError')) {
        try {
          console.log('🔄 Version error detected, clearing database...');
          await EventStorage.clearDatabase();
          // Try to load events again (should create new database)
          const storedEvents = await EventStorage.getAllEvents();
          setEvents(storedEvents);
          organizeEventsByCategory(storedEvents);
        } catch (clearError) {
          console.error('❌ Error clearing database:', clearError);
        }
      }
    }
  };

  const organizeEventsByCategory = (events: Event[]) => {
    console.log(`🏗️ Organizing ${events.length} events into venues...`);
    console.log('📋 Events to organize:', events);
    
    if (events.length === 0) {
      console.log('⚠️ No events to organize, setting venues to empty array');
                setCategories([]);
      return;
    }
    
    // Create the 5 main category columns
    const categoryColumns: { [key: string]: { name: string; venues: Venue[] } } = {
      'biking': { name: 'BIKING', venues: [] },
      'music': { name: 'MUSIC', venues: [] },
      'movies': { name: 'MOVIES', venues: [] },
      'museums': { name: 'MUSEUMS', venues: [] },
      'lectures': { name: 'LECTURES', venues: [] }
    };

    // Group events by venue first
    const venueMap = new Map<string, Venue>();

    events.forEach((event) => {
      const venueKey = `${event.venue}-${event.category}`;
      console.log(`📍 Processing event: ${event.title} -> venue: ${event.venue} (${event.category})`);
      
      if (!venueMap.has(venueKey)) {
        venueMap.set(venueKey, {
          id: venueKey,
          name: event.venue,
          category: event.category || 'other',
          url: event.url || '',
          events: []
        });
        console.log(`🏢 Created new venue: ${event.venue}`);
      }

      venueMap.get(venueKey)!.events.push(event);
    });

    // Sort events within each venue by date
    venueMap.forEach(venue => {
      venue.events.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    });

    // Categorize venues into the 5 columns
    venueMap.forEach(venue => {
      let targetCategory = 'other';
      
      // Map venues to specific categories
      if (['SF Rando', 'Grizzly Peak Cyclists'].includes(venue.name)) {
        targetCategory = 'biking';
      } else if (['The Independent', 'The Chapel', 'The Knockout', 'Brick and Mortar', 'APE Concerts', 'Cafe du Nord'].includes(venue.name)) {
        targetCategory = 'music';
      } else if (['Roxie'].includes(venue.name)) {
        targetCategory = 'movies';
      } else if (['Green Apple Books', 'City Lights'].includes(venue.name)) {
        targetCategory = 'museums';
      } else if (['City Arts'].includes(venue.name)) {
        targetCategory = 'lectures';
      }
      
      // Add venue to appropriate category
      if (categoryColumns[targetCategory]) {
        categoryColumns[targetCategory].venues.push(venue);
      }
    });

    // Convert to array format for display
    const venueArray = Object.values(categoryColumns).filter(category => category.venues.length > 0);
    
    console.log(`🎯 Final venue array: ${venueArray.length} categories`);
    venueArray.forEach(category => {
      console.log(`  - ${category.name}: ${category.venues.length} venues`);
      category.venues.forEach(venue => {
        console.log(`    * ${venue.name}: ${venue.events.length} events`);
      });
    });
    
    console.log('🏗️ Setting categories state with:', venueArray);
    setCategories(venueArray);
  };

  const refreshEvents = async () => {
    setIsLoading(true);
    try {
      console.log('🔄 Starting refreshEvents...');
      
      // Clear existing events first since we only want real data
      try {
        console.log('🗑️ Clearing existing events...');
        await EventStorage.clearAllEvents();
        console.log('✅ Events cleared');
      } catch (error) {
        console.log('⚠️ Error clearing events, clearing database...');
        await EventStorage.clearDatabase();
        console.log('✅ Database cleared');
      }
      
      // Always use real scraping from the backend
      console.log('🌐 Scraping events from backend...');
      const newEvents = await eventScraper.scrapeAllSources();
      console.log(`📊 Got ${newEvents.length} events from scraper`);
      
      // Store events in IndexedDB
      console.log('💾 Storing events in database...');
      for (const event of newEvents) {
        try {
          await EventStorage.addEvent(event);
          console.log(`✅ Stored: ${event.title}`);
        } catch (error) {
          console.error(`❌ Error storing event ${event.title}:`, error);
        }
      }
      
      // Reload events from storage
      console.log('🔄 Reloading events from storage...');
      await loadEvents();
      console.log('✅ Events reloaded');
      setLastRefresh(new Date());
    } catch (error) {
      console.error('❌ Error refreshing events:', error);
    } finally {
      setIsLoading(false);
      console.log('🏁 Refresh complete');
    }
  };

  const toggleTheme = () => {
    const newTheme = !isDarkMode;
    setIsDarkMode(newTheme);
    localStorage.setItem('theme', newTheme ? 'dark' : 'light');
  };

  const scrollLeft = () => {
    const container = document.getElementById('venue-categories-container');
    if (container) {
      container.scrollBy({ left: -400, behavior: 'smooth' });
    }
  };

  const scrollRight = () => {
    const container = document.getElementById('venue-categories-container');
    if (container) {
      container.scrollBy({ left: 400, behavior: 'smooth' });
    }
  };

  const groupVenuesByCategory = (venues: Venue[]) => {
    return venues.reduce((groups, venue) => {
      const category = venue.category || 'other';
      if (!groups[category]) {
        groups[category] = [];
      }
      groups[category].push(venue);
      return groups;
    }, {} as Record<string, Venue[]>);
  };

  const groupedVenues = groupVenuesByCategory(categories.flatMap(cat => cat.venues));
  console.log('🎭 Grouped venues:', groupedVenues);
  console.log('📊 Categories state:', categories);
  console.log('📊 Events state:', events);
  console.log('🔍 Object.keys(groupedVenues):', Object.keys(groupedVenues));
  console.log('🔍 Object.entries(groupedVenues):', Object.entries(groupedVenues));

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'biking': return '🚴';
      case 'music': return '🎵';
      case 'movies': return '🎬';
      case 'museums': return '🏛️';
      case 'lectures': return '🎓';
      default: return '📅';
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'biking': return 'bg-green-500';
      case 'music': return 'bg-pink-500';
      case 'movies': return 'bg-red-500';
      case 'museums': return 'bg-purple-500';
      case 'lectures': return 'bg-blue-500';
      default: return 'bg-gray-500';
    }
  };

  const getCategoryName = (category: string) => {
    switch (category) {
      case 'biking': return 'BIKING';
      case 'music': return 'MUSIC';
      case 'movies': return 'MOVIES';
      case 'museums': return 'MUSEUMS';
      case 'lectures': return 'LECTURES';
      default: return 'Other Events';
    }
  };

  return (
    <div className={`min-h-screen transition-colors duration-300 ${
      isDarkMode 
        ? 'bg-slate-900 text-slate-100' 
        : 'bg-gray-50 text-gray-900'
    }`}>
      <div className="container mx-auto px-6 py-8 max-w-7xl">
        {/* Header */}
        <div className={`border rounded-lg p-6 mb-8 font-mono ${
          isDarkMode 
            ? 'border-slate-700 bg-slate-800' 
            : 'border-gray-300 bg-white'
        }`}>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold mb-2">Dashboard V3</h1>
              <p className={`text-sm ${
                isDarkMode ? 'text-slate-400' : 'text-gray-600'
              }`}>
                {lastRefresh 
                  ? `Last updated: ${lastRefresh.toLocaleString()}`
                  : 'No recent updates'
                }
              </p>
            </div>
            
            <div className="flex items-center gap-3">
              <button
                onClick={toggleTheme}
                className={`p-2 rounded-md transition-colors ${
                  isDarkMode
                    ? 'hover:bg-slate-700 text-slate-300'
                    : 'hover:bg-gray-100 text-gray-600'
                }`}
              >
                {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
              </button>
              
              <button
                onClick={async () => {
                  try {
                    console.log('🧪 Testing backend connection...');
                    const response = await fetch('http://localhost:3001/health');
                    const data = await response.json();
                    console.log('✅ Backend health check:', data);
                  } catch (error) {
                    console.error('❌ Backend health check failed:', error);
                  }
                }}
                className={`flex items-center gap-2 px-4 py-2 rounded-md font-mono text-sm transition-colors ${
                  isDarkMode
                    ? 'bg-blue-700 hover:bg-blue-600 text-slate-100'
                    : 'bg-blue-200 hover:bg-blue-300 text-gray-800'
                }`}
              >
                🧪 Test Backend
              </button>
              
              <button
                onClick={async () => {
                  try {
                    console.log('🧪 Testing scraping endpoint...');
                    const response = await fetch('http://localhost:3001/api/scrape', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' }
                    });
                    const data = await response.json();
                    console.log('✅ Scraping response:', data);
                    if (data.success) {
                      console.log(`📊 Got ${data.events.length} events from backend`);
                      // Update the events state directly
                      setEvents(data.events);
                      organizeEventsByCategory(data.events);
                    }
                  } catch (error) {
                    console.error('❌ Scraping test failed:', error);
                  }
                }}
                className={`flex items-center gap-2 px-4 py-2 rounded-md font-mono text-sm transition-colors ${
                  isDarkMode
                    ? 'bg-green-700 hover:bg-green-600 text-slate-100'
                    : 'bg-green-200 hover:bg-green-300 text-gray-800'
                }`}
              >
                🧪 Test Scraping
              </button>
              
              <button
                onClick={refreshEvents}
                disabled={isLoading}
                className={`flex items-center gap-2 px-4 py-2 rounded-md font-mono text-sm transition-colors ${
                  isDarkMode
                    ? 'bg-slate-700 hover:bg-slate-600 text-slate-100'
                    : 'bg-gray-200 hover:bg-gray-300 text-gray-800'
                } ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
                {isLoading ? 'Refreshing...' : 'Refresh Events'}
              </button>
            </div>
          </div>
        </div>

        {/* Today's Events Ticker */}
        <EventTicker events={events} isDarkMode={isDarkMode} />

        {/* Horizontal Scrolling Venue Categories */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold font-mono">Venue Categories</h2>
            <div className="flex gap-2">
              <button
                onClick={scrollLeft}
                className={`p-2 rounded-md transition-colors ${
                  isDarkMode
                    ? 'bg-slate-700 hover:bg-slate-600 text-slate-100'
                    : 'bg-gray-200 hover:bg-gray-300 text-gray-800'
                }`}
              >
                <ArrowLeft size={20} />
              </button>
              <button
                onClick={scrollRight}
                className={`p-2 rounded-md transition-colors ${
                  isDarkMode
                    ? 'bg-slate-700 hover:bg-slate-600 text-slate-100'
                    : 'bg-gray-200 hover:bg-gray-300 text-gray-800'
                }`}
              >
                <ArrowRight size={20} />
              </button>
            </div>
          </div>
          
          <div 
            id="venue-categories-container"
            className="flex gap-6 overflow-x-auto scrollbar-hide pb-4"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {Object.entries(groupedVenues).map(([category, categoryVenues]) => {
              console.log(`🎭 Rendering category: ${category} with ${categoryVenues.length} venues`);
              return (
                <div 
                  key={category} 
                  className={`flex-shrink-0 w-80 border rounded-lg p-6 font-mono ${
                    isDarkMode 
                      ? 'border-slate-700 bg-slate-800' 
                      : 'border-gray-300 bg-white'
                  }`}
                >
                  <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                    <span className="text-2xl">{getCategoryIcon(category)}</span>
                    <div className={`w-3 h-3 rounded-full ${getCategoryColor(category)}`}></div>
                    {getCategoryName(category)} ({categoryVenues.length} venues)
                  </h3>
                  
                  <div className="space-y-4">
                    {categoryVenues.map((venue) => (
                      <VenueNode 
                        key={venue.id} 
                        venue={venue} 
                        isDarkMode={isDarkMode} 
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {categories.length === 0 && !isLoading && (
          <div className={`border rounded-lg p-12 text-center font-mono ${
            isDarkMode 
              ? 'border-slate-700 bg-slate-800' 
              : 'border-gray-300 bg-white'
          }`}>
            <h3 className="text-xl font-bold mb-2">No Event Data Available</h3>
            <p className={`mb-4 ${
              isDarkMode ? 'text-slate-400' : 'text-gray-600'
            }`}>
              Click "Refresh Events" to fetch live data from venue websites.
            </p>
            <p className={`text-sm ${
              isDarkMode ? 'text-slate-500' : 'text-gray-500'
            }`}>
              Real scraping will attempt to fetch events from configured venue sources.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
