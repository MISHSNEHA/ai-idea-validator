# AI Idea Validator Pro

A production-quality full-stack web application that allows users to input a startup idea and receive an instant, AI-driven market analysis. The tool performs a real-time web search (to find competitors and trends) and uses OpenAI's GPT models to provide a structured evaluation.

## Features

- **Real-Time Analysis**: Searches the web for relevant competitors and market context using SerpAPI.
- **AI Evaluation**: Connects to OpenAI to grade the idea, returning a structured JSON response.
- **Beautiful UI**: Modern, glassmorphism-inspired design with animations and responsive layout.
- **Robust Backend**: Flask application with proper error handling, logging, and environment variable management.

## Tech Stack

- **Backend**: Python, Flask
- **Frontend**: HTML5, Vanilla CSS, Vanilla JavaScript
- **APIs**: OpenAI API, SerpAPI (optional but recommended for live search)

## Setup Instructions

### 1. Requirements

Make sure you have Python 3.8+ installed.

### 2. Installation

1. Clone or download the repository to your local machine.
2. Open a terminal in the project directory.
3. Create a virtual environment (optional but recommended):
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```
4. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

### 3. Environment Variables

1. Rename the `.env.example` file to `.env` (or create a new `.env` file).
2. Open the `.env` file and set your API keys:
   ```dotenv
   OPENAI_API_KEY=your_real_openai_api_key
   SERPAPI_API_KEY=your_real_serpapi_key_here
   ```
   *(Note: If you do not have a SerpAPI key, the search will fallback gracefully and only use OpenAI's baseline knowledge).*

### 4. Running the App

1. Start the Flask server:
   ```bash
   python app.py
   ```
2. Open your browser and navigate to: `http://localhost:5000`

## File Structure

- `/app.py`: Main Flask server and API logic.
- `/templates/index.html`: The frontend layout.
- `/static/styles.css`: The styling and animations.
- `/static/script.js`: Client-side logic for API requests and UI state.
- `/requirements.txt`: Python package dependencies.
- `/.env.example`: Template for environment variables.
