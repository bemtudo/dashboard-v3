import { Event } from '../types/Event';

class EventStorage {
  private dbName = 'EventDashboard';
  private version = 2;
  private storeName = 'events';

  private async getDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.version);
      
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
      
      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        console.log(`Upgrading database from version ${event.oldVersion} to ${event.newVersion}`);
        
        // Delete existing object store if it exists
        if (db.objectStoreNames.contains(this.storeName)) {
          db.deleteObjectStore(this.storeName);
        }
        
        // Create new object store
        const store = db.createObjectStore(this.storeName, { keyPath: 'id' });
        store.createIndex('url', 'url', { unique: true });
        store.createIndex('date', 'date');
        store.createIndex('source', 'source');
        
        console.log('Database schema updated successfully');
      };
    });
  }

  async addEvent(eventData: Omit<Event, 'id' | 'scrapedAt'>): Promise<void> {
    const db = await this.getDB();
    const transaction = db.transaction([this.storeName], 'readwrite');
    const store = transaction.objectStore(transaction.objectStoreNames[0]);
    
    const event: Event = {
      ...eventData,
      id: this.generateId(),
      scrapedAt: new Date().toISOString()
    };

    return new Promise((resolve, reject) => {
      const request = store.put(event);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
    });
  }

  async getAllEvents(): Promise<Event[]> {
    const db = await this.getDB();
    const transaction = db.transaction([this.storeName], 'readonly');
    const store = transaction.objectStore(transaction.objectStoreNames[0]);
    
    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const events = request.result || [];
        // Sort by date
        events.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        resolve(events);
      };
    });
  }

  async clearAllEvents(): Promise<void> {
    const db = await this.getDB();
    const transaction = db.transaction([this.storeName], 'readwrite');
    const store = transaction.objectStore(transaction.objectStoreNames[0]);
    
    return new Promise((resolve, reject) => {
      const request = store.clear();
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
    });
  }

  async clearDatabase(): Promise<void> {
    try {
      console.log('Clearing entire database...');
      const request = indexedDB.deleteDatabase(this.dbName);
      
      return new Promise((resolve, reject) => {
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          console.log('Database cleared successfully');
          resolve();
        };
      });
    } catch (error) {
      console.error('Error clearing database:', error);
      throw error;
    }
  }

  private generateId(): string {
    return `event_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

export default new EventStorage();
