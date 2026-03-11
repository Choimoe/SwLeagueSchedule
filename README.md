# SwLeagueSchedule

A web-based team schedule generator for 4-player games that minimizes team conflicts and balances game participation.

## Features

- Generate optimized schedules for 4-player team matches
- Minimize repeat matchups between teams
- Balance the number of games each team plays
- Support for custom team counts (4-32), rounds (1-640), and matches per round
- Export schedules to CSV format
- Real-time progress tracking during generation
- Multi-threaded computation using Web Workers for fast processing

## How It Works

The scheduler uses a greedy heuristic algorithm to construct schedules that:
1. Tracks encounter frequency between teams
2. Balances game participation across all teams
3. Iteratively optimizes schedules through multiple passes
4. Selects the best result based on minimizing max conflicts and variance

## Usage

1. Open `index.html` in a web browser
2. Configure parameters:
   - Total Teams (N): Number of teams
   - Rounds (M): Number of competition rounds
   - Matches per Round (K): Simultaneous games per round
3. Click "Generate Schedule" to create the schedule
4. View results and export to CSV if needed

Advanced options include custom team names and iteration count for optimization.

## Technical Stack

- HTML5 for structure
- CSS3 for styling
- Vanilla JavaScript for application logic
- Web Workers for background computation
- No external dependencies

## File Structure

- `index.html` - Main application interface
- `js/app.js` - Application entry point and UI logic
- `js/scheduler.js` - Schedule generation algorithm
- `js/scheduler-worker.js` - Web Worker for background processing
- `js/renderer.js` - Result visualization and table rendering
- `css/style.css` - Application styling

## Deployment

This application is deployed automatically to GitHub Pages on every push to the main branch.
