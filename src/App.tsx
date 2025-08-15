import React, { useState, useEffect } from 'react';
import { RefreshCw, Sun, Moon, ArrowLeft, ArrowRight } from 'lucide-react';
import EventStorage from './utils/EventStorage';
import EventScraper from './utils/EventScraper';
import EventTicker from './components/EventTicker';
import VenueNode from './components/VenueNode';
import { Event, Venue } from './types/Event';

function App() {
  const [events, setEvents] = useState<Event[]>([]);
  const [venues, setVenues] = useState<Venue[]>([]);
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
    // Music venues
    EventScraper.addWebsiteSource('music', 'Roxie', 'https://roxie.com/calendar/');
    EventScraper.addWebsiteSource('music', 'The Independent', 'https://www.theindependentsf.com/');
    EventScraper.addWebsiteSource('music', 'The Chapel', 'https://thechapelsf.com/music/');
    EventScraper.addWebsiteSource('music', 'The Knockout', 'https://theknockoutsf.com/calendar2');
    EventScraper.addWebsiteSource('music', 'Brick and Mortar', 'https://www.brickandmortarmusic.com/calendar/');
    EventScraper.addWebsiteSource('music', 'Ape Concerts', 'https://apeconcerts.com/calendar/');
    EventScraper.addWebsiteSource('music', 'Cafe du Nord', 'https://cafedunord.com/');
    
    // Cycling venues
    EventScraper.addWebsiteSource('cycling', 'SF Rando', 'https://sfrandonneurs.org/');
    EventScraper.addWebsiteSource('cycling', 'Grizzly Peak Cyclists', 'https://www.grizz.org/rides/');
    
    // Arts venues
    EventScraper.addWebsiteSource('museums', 'City Arts', 'https://www.cityarts.net/events/');
    
    // Bookstores
    EventScraper.addWebsiteSource('museums', 'Green Apple Books', 'https://greenapplebooks.com/events/calendar');
    EventScraper.addWebsiteSource('museums', 'City Lights', 'https://citylights.com/events/');
    
    // TODO: Add Strava API integration for group rides
  };

  const loadEvents = async () => {
    try {
      const storedEvents = await EventStorage.getAllEvents();
      setEvents(storedEvents);
      organizeEventsByVenue(storedEvents);
    } catch (error) {
      console.error('Error loading events:', error);
      
      // If it's a version error, clear the database and try again
      if (error instanceof Error && error.message.includes('VersionError')) {
        try {
          await EventStorage.clearDatabase();
          // Try to load events again (should create new database)
          const storedEvents = await EventStorage.getAllEvents();
          setEvents(storedEvents);
          organizeEventsByVenue(storedEvents);
        } catch (clearError) {
          console.error('Error clearing database:', clearError);
        }
      }
    }
  };

  const organizeEventsByVenue = (events: Event[]) => {
    if (events.length === 0) {
      setVenues([]);
      return;
    }
    
    const venueMap = new Map<string, Venue>();

    events.forEach((event) => {
      const venueKey = `${event.venue}-${event.category}`;
      
      if (!venueMap.has(venueKey)) {
        venueMap.set(venueKey, {
          id: venueKey,
          name: event.venue,
          category: event.category || 'other',
          url: event.url || '',
          events: []
        });
      }

      venueMap.get(venueKey)!.events.push(event);
    });

    // Sort events within each venue by date
    venueMap.forEach(venue => {
      venue.events.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    });

    const venueArray = Array.from(venueMap.values());
    setVenues(venueArray);
  };

  const refreshEvents = async () => {
    setIsLoading(true);
    try {
      // Clear existing events first since we only want real data
      try {
        await EventStorage.clearAllEvents();
      } catch (error) {
        await EventStorage.clearDatabase();
      }
      
      // Always use real scraping from the backend
      const newEvents = await EventScraper.scrapeAllSources();
      
      // Store events in IndexedDB
      for (const event of newEvents) {
        try {
          await EventStorage.addEvent(event);
        } catch (error) {
          console.error(`Error storing event ${event.title}:`, error);
        }
      }
      
      // Reload events from storage
      await loadEvents();
      setLastRefresh(new Date());
    } catch (error) {
      console.error('Error refreshing events:', error);
    } finally {
      setIsLoading(false);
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

  const groupedVenues = groupVenuesByCategory(venues);

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'museums': return '🏛️';
      case 'music': return '🎵';
      case 'cycling': return '🚴';
      case 'comedy': return '🎭';
      case 'food': return '🍽️';
      case 'tech': return '💻';
      default: return '📅';
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'museums': return 'bg-purple-500';
      case 'music': return 'bg-pink-500';
      case 'cycling': return 'bg-green-500';
      case 'comedy': return 'bg-yellow-500';
      case 'food': return 'bg-orange-500';
      case 'tech': return 'bg-blue-500';
      default: return 'bg-gray-500';
    }
  };

  const getCategoryName = (category: string) => {
    switch (category) {
      case 'museums': return 'Museums & Arts';
      case 'music': return 'Music & Concerts';
      case 'cycling': return 'Cycling & Outdoors';
      case 'comedy': return 'Comedy & Entertainment';
      case 'food': return 'Food & Drink';
      case 'tech': return 'Tech & Startups';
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
            {Object.entries(groupedVenues).map(([category, categoryVenues]) => (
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
            ))}
          </div>
        </div>

        {venues.length === 0 && !isLoading && (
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
