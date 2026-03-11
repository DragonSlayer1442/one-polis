# OnePolis API

## Overview

OnePolis API is a social media monitoring and sentiment analysis service for telecom companies in Albania.

The API collects comments from multiple platforms and analyzes brand reputation using sentiment analysis.

Currently supported companies:

* One Albania
* Vodafone Albania

---

## Features

* Scrape mentions from web and social platforms
* Store comments in Supabase
* Sentiment analysis
* Reputation comparison
* Platform statistics
* Alert system for negative sentiment spikes

---

## Tech Stack

Backend:

* Node.js
* Express

Database:

* Supabase (PostgreSQL)

Hosting:

* Vercel

APIs:

* RapidAPI (Facebook scraping)
* OpenAI (optional AI analysis)

---

## API Endpoints

### Analyze comments

GET

/api/analyzecomments?company=One%20Albania

Returns sentiment statistics for a company.

---

### Compare companies

GET

/api/compare?company1=One%20Albania&company2=Vodafone%20Albania

Returns sentiment comparison between two companies.

---

### Alerts

GET

/api/alerts?company=One%20Albania

Detects if negative sentiment exceeds a defined threshold.

---

### Platform statistics

GET

/api/platformstats?company=One%20Albania

Returns comment distribution across platforms.

---

## Environment Variables

Create a `.env` file:

SUPABASE_URL=your_project_url
SUPABASE_KEY=your_public_key
RAPIDAPI_KEY=your_rapidapi_key
OPENAI_KEY=your_openai_key

---

## Installation

Clone the repository

git clone https://github.com/yourusername/onepolis-api

Install dependencies

npm install

Run the server

node server.js

---

## Deployment

The API can be deployed easily on Vercel.

Steps:

1. Push the project to GitHub
2. Import the repository into Vercel
3. Add environment variables
4. Deploy

---

## Database Schema

comments table

id
company
platform
sentiment
text
created_at

---

## License

MIT
