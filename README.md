
# NATS Explorer

A real-time subject hierarchy visualizer for NATS, built with Angular and TailwindCSS.

## Features
- **Dynamic Tree View**: Automatically builds a subject hierarchy based on incoming messages.
- **Heatmap**: Visual indicators for message rates (Green/Yellow/Red/Purple).
- **Inspector**: View payloads and stats for specific subjects.
- **Zoneless Angular**: Uses the latest Angular signals and zoneless change detection for high performance.

## Quick Start (Docker)

The easiest way to run NATS Explorer is with Docker Compose. This starts both the web application and a NATS server configured with WebSockets.

1. **Run Docker Compose**
   ```bash
   docker-compose up -d
   ```

2. **Open the App**
   Navigate to [http://localhost:4200](http://localhost:4200).

3. **Connect**
   Click "Connect". The default URL `ws://localhost:9222` will connect to the local NATS server started by Docker.

## Local Development (Manual)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd nats-explorer
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Install NATS WebSocket Client**
   This project requires the NATS WebSocket client to be installed locally:
   ```bash
   npm install nats.ws
   ```

### Running the App

Run the development server:
```bash
npm run dev
# OR
ng serve
```

Navigate to `http://localhost:4200/`.

### Connecting to NATS

1. Ensure your NATS server has WebSockets enabled.
   Example `nats-server.conf`:
   ```conf
   websocket {
       port: 9222
       no_tls: true
   }
   ```

2. **Browser Security (IMPORTANT)**:
   - If you run this app on `http://localhost:4200`, you can connect to `ws://localhost:9222` easily.
   - If you run this app on **HTTPS** (e.g., in a production deployment), browsers will **BLOCK** connections to insecure `ws://` addresses ("Mixed Content"). You must either:
     - Use `wss://` (Secure WebSockets).
     - OR Configure your browser to allow insecure content for that specific site.

## Troubleshooting

- **Error: "Cannot find module 'nats.ws'"**: Run `npm install nats.ws`.
- **"Connection Failed" immediately**: Check if you are mixing HTTPS and WS. Check the browser console for "Mixed Content" warnings.
