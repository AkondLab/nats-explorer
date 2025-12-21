# NATS Explorer

A real-time subject hierarchy visualizer for NATS, built with Angular 19+ and TailwindCSS.

## Features
- **Dynamic Tree View**: Automatically builds a subject hierarchy based on incoming messages.
- **Heatmap**: Visual indicators for message rates (Green/Yellow/Red/Purple).
- **Inspector**: View payloads and stats for specific subjects.
- **Zoneless Angular**: Uses the latest Angular signals for high performance.

---

## Installation & Running

You can run this application using **Docker (Method 1)** or **Locally (Method 2)**.

### Method 1: Docker (Recommended)
This method runs the Web UI and a local NATS server (configured with WebSockets) in isolated containers.

**Prerequisites:** [Docker Desktop](https://www.docker.com/products/docker-desktop/) or Docker Engine.

1. **Clone the repository**
   ```bash
   git clone https://github.com/majkelx/nats-explorer.git
   cd nats-explorer
   ```

2. **Start the App**
   ```bash
   docker-compose up -d
   ```

3. **Open the App**
   - Access the UI: [http://localhost:4200](http://localhost:4200)
   - Click **Connect** (Default: `ws://localhost:9222`)

4. **Stop the App**
   ```bash
   docker-compose down
   ```

---

### Method 2: Local CLI ("In Place")
Run the application directly on your machine using Node.js.

**Prerequisites:** 
- [Node.js](https://nodejs.org/) **v18.19.1+** or **v20.11.1+** (Angular 19 requires these versions).
- A running NATS server (if you want to see real data).

1. **Clone the repository**
   ```bash
   git clone https://github.com/majkelx/nats-explorer.git
   cd nats-explorer
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```
   *Note: If you encounter dependency errors, ensure your Node.js version meets the prerequisites.*

3. **Run Development Server**
   ```bash
   npm start
   ```
   *This command runs `ng serve`.*

4. **Open the App**
   - Access the UI: [http://localhost:4200](http://localhost:4200)

---

## How to Upgrade

When changes are made to the code repository, follow these steps to update your running application.

### Updating Method 1 (Docker)

1. **Pull latest code**
   ```bash
   git pull
   ```

2. **Rebuild and Restart Containers**
   This forces Docker to rebuild the Angular app with the new code.
   ```bash
   docker-compose up -d --build
   ```

### Updating Method 2 (Local CLI)

1. **Pull latest code**
   ```bash
   git pull
   ```

2. **Update Dependencies**
   (Optional, but recommended in case package.json changed)
   ```bash
   npm install
   ```

3. **Restart the Server**
   If the server is running, stop it (Ctrl+C), then:
   ```bash
   npm start
   ```

---

## Configuration & Troubleshooting

### Connecting to NATS
The application uses **WebSockets** to connect to NATS.
- **Port**: Usually `9222` (if configured manually) or `80/443` (if behind a load balancer).
- **Protocol**: 
  - Use `ws://` for localhost or http sites.
  - Use `wss://` (Secure) if the app is hosted on HTTPS.

### Mixed Content Error
If you deploy this app to an HTTPS domain, browsers will block connections to insecure `ws://` addresses.
- **Fix 1**: Use `wss://` (Secure WebSockets).
- **Fix 2**: For local/internal testing, click the "Lock/Not Secure" icon in your browser URL bar -> Site Settings -> **Allow Insecure Content**.

### Enable WebSockets on NATS Server
If running your own NATS server binary (not the Docker one provided), ensure you enable WebSockets in your config:
```conf
websocket {
    port: 9222
    no_tls: true # set to false if using certs
}
```