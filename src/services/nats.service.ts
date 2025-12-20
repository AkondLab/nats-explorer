
import { Injectable, signal } from '@angular/core';
import { connect, StringCodec, NatsConnection, Msg } from 'nats.ws';

@Injectable({
  providedIn: 'root'
})
export class NatsService {
  private nc: NatsConnection | null = null;
  private codec = StringCodec();
  
  // State
  isConnected = signal(false);
  connectionError = signal<string | null>(null);
  isSimulating = signal(false);

  // Message Callback
  private onMessageCallback: ((subject: string, data: any, payloadSize: number) => void) | null = null;
  
  // Simulation Timer
  private simInterval: any;

  constructor() {}

  async connect(url: string) {
    this.connectionError.set(null);
    this.isConnected.set(false);
    
    let targetUrl = url.trim();

    // 1. Intelligent Protocol Inference
    if (!targetUrl.match(/^[a-z]+:\/\//i)) {
       const isHttps = window.location.protocol === 'https:';
       targetUrl = (isHttps ? 'wss://' : 'ws://') + targetUrl;
    }

    try {
      console.log(`Attempting NATS connection to ${targetUrl}...`);

      // 2. Connect using local package
      // Nats.ws connect returns a Promise<NatsConnection>
      this.nc = await connect({ 
        servers: [targetUrl],
        maxReconnectAttempts: 10,
        reconnectTimeWait: 1000,
        waitOnFirstConnect: true,
        timeout: 20000 
      });
      
      this.isConnected.set(true);
      this.isSimulating.set(false);
      
      this.subscribeToAll();
      console.log('Connected to NATS at', targetUrl);

    } catch (err: any) {
      console.error('NATS Connection failed:', err);
      
      let msg = err.message || 'Connection failed';
      
      const isMixedContent = window.location.protocol === 'https:' && targetUrl.toLowerCase().startsWith('ws:');
      
      if (isMixedContent && !msg.includes('timeout')) {
         msg += ' (Check if your browser blocked ws:// from https://)';
      }
      
      this.connectionError.set(msg);
      this.isConnected.set(false);
      this.nc = null;
      throw err;
    }
  }

  async disconnect() {
    if (this.simInterval) {
      clearInterval(this.simInterval);
      this.simInterval = null;
    }

    if (this.nc) {
      await this.nc.close();
      this.nc = null;
    }
    this.isConnected.set(false);
    this.isSimulating.set(false);
  }

  setMessageCallback(cb: (subject: string, data: any, payloadSize: number) => void) {
    this.onMessageCallback = cb;
  }

  private async subscribeToAll() {
    if (!this.nc) return;

    try {
      const sub = this.nc.subscribe('>');
      
      // Process messages async
      (async () => {
        for await (const m of sub) {
          if (this.onMessageCallback) {
            const decoded = this.codec.decode(m.data);
            // Try parse JSON, else string
            let payload = decoded;
            try {
               payload = JSON.parse(decoded);
            } catch (e) {
               // keep as string
            }
            this.onMessageCallback(m.subject, payload, m.data.length);
          }
        }
      })();
    } catch (err) {
      console.error('Subscription error', err);
    }
  }

  // --- Simulation Mode ---
  startSimulation() {
    this.disconnect();
    this.isSimulating.set(true);
    this.isConnected.set(true); // Treat sim as connected

    const subjects = [
      'orders.new', 'orders.processed', 'orders.failed',
      'users.signup', 'users.login', 'users.logout',
      'system.metrics.cpu', 'system.metrics.memory', 'system.logs.error',
      'iot.sensors.temp.living_room', 'iot.sensors.temp.kitchen',
      'iot.sensors.humidity.living_room'
    ];

    this.simInterval = setInterval(() => {
      if (!this.onMessageCallback) return;
      
      // Burst of messages
      const count = Math.floor(Math.random() * 5) + 1;
      for (let i = 0; i < count; i++) {
        const subj = subjects[Math.floor(Math.random() * subjects.length)];
        const data = { timestamp: Date.now(), value: Math.random() * 100, simulated: true };
        this.onMessageCallback(subj, data, JSON.stringify(data).length);
      }
    }, 100); // every 100ms
  }
}
