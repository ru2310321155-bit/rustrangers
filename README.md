# rustrangers

An anonymous, ephemeral real-time text chat platform built with React, Tailwind CSS, Express, and WebSockets. Connect one-on-one with strangers with zero sign-up, zero trackers, and zero persistent chat logs.

## Features

- **No Accounts Required:** Jump straight into a conversation after confirming you are 18+ years old.
- **Real-Time WebSocket Matching:** Instant FIFO pairing via a stateful Express + `ws` WebSocket server, with live online and queue counts.
- **Ephemeral Conversations:** Messages exist only in volatile server memory during the active room and are wiped immediately when either participant disconnects or clicks **Next Stranger**.
- **Typing Indicators & Bilingual Support:** Full UTF-8 support for English and Bangla (`বাংলা`) messaging with live typing status.
- **Mutual Local Friends:** After exchanging at least 3 messages each, either participant can send a friend request. Mutual friends are stored locally in the browser (`localStorage`), show live online status, and can invite each other directly into private rooms.
- **Safety & Moderation:** Built-in rate limiting plus one-click **Report & Block** that closes the room, blocks re-matching with that peer, and captures only the last 10 messages for safety review.
- **Light & Dark Themes:** Persistent dual-theme interface.

## Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Lucide Icons, Vite
- **Backend:** Node.js, Express, `ws` (WebSockets)

## Getting Started

### Prerequisites

- Node.js 20+ (tested on Node.js 22)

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
  - Environment Variable: `NODE_ENV=production`
