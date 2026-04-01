import os
import json
import logging
from flask import Flask, render_template, request, jsonify
from dotenv import load_dotenv
from openai import OpenAI
import requests

# Load environment variables (override so flask reloads pick up .env edits)
load_dotenv(override=True)

# Configure logging
logging.basicConfig(level=logging.DEBUG, format='%(asctime)s - %(levelname)s - %(message)s')

app = Flask(__name__)

# Initialize AI Client strictly with Groq
try:
    GROQ_API_KEY = os.getenv("GROQ_API_KEY")
    if not GROQ_API_KEY:
        raise Exception("GROQ_API_KEY is missing from .env file!")
        
    openai_client = OpenAI(
        api_key=GROQ_API_KEY,
        base_url="https://api.groq.com/openai/v1"
    )
    # Using LLaMA 3.3 70B Versatile, the currently supported model on Groq
    MODEL_NAME = "llama-3.3-70b-versatile" 
    logging.info(f"Connected exclusively to Groq using {MODEL_NAME}.")
except Exception as e:
    logging.error(f"Failed to initialize AI client: {e}")
    openai_client = None

SERPAPI_API_KEY = os.getenv("SERPAPI_API_KEY")

def perform_web_search(query):
    """
    Perform a real-time web search for competitors and trends using SerpAPI.
    If SerpAPI fails or is not configured, returns a mock/fallback string or empty data.
    """
    if not SERPAPI_API_KEY or SERPAPI_API_KEY == "your_serpapi_api_key_here":
        logging.warning("SerpAPI key is missing or invalid. Skipping real web search.")
        return "No real-time web search data available (SerpAPI key missing)."
        
    search_url = "https://serpapi.com/search"
    params = {
        "engine": "google",
        "q": f"{query} startups competitors",
        "api_key": SERPAPI_API_KEY,
        "num": 5
    }
    
    try:
        response = requests.get(search_url, params=params, timeout=10)
        response.raise_for_status()
        data = response.json()
        
        # Extract organic results
        results = data.get("organic_results", [])
        snippets = [f"{res.get('title')}: {res.get('snippet')}" for res in results]
        
        search_summary = "\n".join(snippets)
        logging.debug(f"Search summary: {search_summary}")
        return search_summary
    except Exception as e:
        logging.error(f"SerpAPI search failed: {e}")
        return f"Web search failed: {str(e)}"

def analyze_idea_with_openai(idea, search_context):
    """
    Use OpenAI to analyze the idea and return structured JSON.
    """
    if not openai_client:
        raise Exception("OpenAI client not configured. Check OPENAI_API_KEY.")
        
    system_prompt = """You are a senior startup analyst and venture capitalist. 
Your task is to analyze a startup idea and provide a highly critical, realistic, and insightful evaluation based on the user's idea and the provided web search context.

You MUST respond strictly in valid JSON format with the following keys exactly:
{
  "target_users": "Description of the target audience",
  "problem_statement": "Clear definition of the problem being solved",
  "market_potential": "Assessment of the market size and scalability",
  "swot_analysis": {
    "strengths": ["list of strengths (2-3 items)"],
    "weaknesses": ["list of weaknesses (2-3 items)"],
    "opportunities": ["list of opportunities (2-3 items)"],
    "threats": ["list of threats (2-3 items)"]
  },
  "swot_scores": {
    "strengths": 0, // Score 0-10 on intensity
    "weaknesses": 0, // Score 0-10
    "opportunities": 0, // Score 0-10
    "threats": 0 // Score 0-10
  },
  "failure_risks": ["list of reasons why this idea might fail (2-3 items)"],
  "competitors": [
    {
      "name": "Competitor Name",
      "description": "Brief description of the competitor"
    }
  ],
  "improvement_suggestions": "Actionable suggestions to pivot or improve the idea",
  "idea_score": 0,  // An integer from 0 to 100 representing viability
  "trend_score": 0  // An integer from 0 to 100 representing search trend momentum
}

Ensure the response contains only the JSON object and nothing else. No markdown wrappers like ```json if you can avoid it.
"""

    user_prompt = f"Startup Idea: {idea}\n\nSearch Context (Recent Competitors/Trends):\n{search_context}\n\nPlease analyze this idea and return the JSON."

    try:
        response = openai_client.chat.completions.create(
            model=MODEL_NAME,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            temperature=0.7,
            response_format={ "type": "json_object" }
        )
        
        content = response.choices[0].message.content
        logging.debug(f"Raw OpenAI response: {content}")
        
        # Parse JSON
        result_json = json.loads(content)
        return result_json
        
    except json.JSONDecodeError as jde:
        logging.error(f"Failed to parse OpenAI JSON: {jde}")
        logging.error(f"Raw content was: {content}")
        raise Exception("AI did not return valid JSON.")
    except Exception as e:
        logging.error(f"OpenAI API error: {e}")
        raise Exception(f"Failed to communicate with AI: {str(e)}")


@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/analyze', methods=['POST'])
def analyze():
    data = request.json
    idea = data.get('idea', '').strip()
    
    if not idea:
        logging.warning("Received empty idea in request.")
        return jsonify({"error": "Please enter a valid startup idea."}), 400
        
    logging.info(f"Analyzing idea: {idea}")
    
    try:
        # Step 1: Web Search for context
        search_context = perform_web_search(idea)
        
        # Step 2: AI Analysis
        analysis_result = analyze_idea_with_openai(idea, search_context)
        
        # Validate returned JSON structure briefly
        required_keys = [
            "target_users", "problem_statement", "market_potential", 
            "competitors", "improvement_suggestions", "idea_score",
            "swot_analysis", "swot_scores", "failure_risks", "trend_score"
        ]
        for key in required_keys:
            if key not in analysis_result:
                logging.warning(f"Missing key '{key}' in AI response. Adding default.")
                analysis_result[key] = "N/A"
                
        # Ensure competitors is a list
        if not isinstance(analysis_result.get("competitors"), list):
            analysis_result["competitors"] = []
            
        return jsonify(analysis_result)

    except Exception as e:
        logging.error(f"Error during analysis: {e}")
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
