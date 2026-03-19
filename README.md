# PathFinder

PathFinder is an Expo React Native app for live route tracking with local activity history.

## Repository

GitHub: `https://github.com/<your-username>/PathFinder`

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Add your MapTiler API key:

   - Copy `.env.example` to `.env`
   - Set `EXPO_PUBLIC_MAPTILER_KEY=<your_key>`

3. Start the app:

   ```bash
   npm start -- --clear
   ```

## Features

- Live map with MapTiler tiles
- Real-time GPS tracking and route polyline
- Live duration and distance stats
- Stop and save activities to AsyncStorage
- History list with detail route replay

## AI Tools Used

- Cursor
- ChatGPT

They helped speed up implementation, debugging, UI iteration, and architecture decisions (hooks, state management, and map integration).

## Biggest Vibe Coding Challenge

The biggest challenge was showing the walked route and rendering the map correctly at the same time in the Activity Details screen.  
This required iterative fixes around map rendering behavior, tile loading, camera region handling, and route polyline display.
