# rustrangers

An anonymous, ephemeral real-time text chat platform built with React, Tailwind CSS, Express, and WebSockets. Connect one-on-one with strangers with zero sign-up, zero trackers, and zero persistent chat logs.

## Features

- **No Accounts Required:** Jump straight into a conversation after confirming you are 18+ years old.
- **Real-Time WebSocket Matching:** Instant FIFO pairing via a stateful Express + `ws` WebSocket server, with live online and queue counts.
- **Ephemeral Conversations:** Messages exist only in volatile server memory during the active room and are wiped immediately when either participant disconnects or clicks **Next Stranger**.
- **Live Typing, Seen Receipts & Reactions:** Animated three-dot typing bubble, real-time **Seen** indicators, and synced emoji reactions (`❤️`, `😂`, `👍`).
- **Safety & Moderation:** Built-in anti-flood rate limiting plus one-click **Report & Block** that closes the room, blocks re-matching with that peer, and captures only the last 10 messages for safety review.
- **Light & Dark Themes:** Persistent dual-theme interface with custom vector branding.

## Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Lucide Icons, Vite
- **Backend:** Node.js 22+, Express, `ws` (WebSockets)

## Getting Started

### Prerequisites

- Node.js 22+ (required to run `server.ts` natively with `node server.ts` in production)

### Installation

```bash
npm install
```

### Run in Development

```bash
npm run dev
```

The app and WebSocket server both run on `http://localhost:3000`. Open two browser tabs to test real-time two-person matching locally.

### Production Build & Start

```bash
npm run build
NODE_ENV=production npm start
```

## Deployment

Because **rustrangers** uses a persistent WebSocket server (`server.ts`), deploy it to a Node-capable platform rather than a static-only host:

- **Render (Free Web Service, no card required):**
  - Build Command: `npm install && npm run build`
  - Start Command: `npm start`
  - Environment Variables: `NODE_ENV=production`, `NODE_VERSION=22`
