# BigQuery Release Notes Hub & Tweet Share

An interactive, modern web application that fetches, parses, and formats the official Google Cloud BigQuery release notes RSS feed, providing developers and tech-advocates with an easy-to-use search interface and a built-in Tweet (X) composer to share updates instantly.

## 🚀 Features

- **Real-Time Feed Integration**: Fetches and parses Google Cloud BigQuery release notes directly from the official XML feed on-demand.
- **Advanced Parse & Categorize**: Automatically splits multi-item feed updates into individual cards categorized as **Features**, **Changes**, **Announcements**, or **Deprecations** using BeautifulSoup.
- **Dynamic Search & Filtering**: Instant, client-side keyword search (e.g., `ML`, `Vector Search`, `Connected Sheets`) and category-based filtering.
- **Tweet (X) Composer Sidebar**:
  - Click on any release card to automatically load it into the composer.
  - Interactive character count visual progress bar (max 280 characters).
  - Quick hashtag chips integration (`#BigQuery`, `#GoogleCloud`, `#GCP`, `#DataAnalytics`).
  - Copy tweet text to clipboard or post directly to X.
- **Glassmorphic Dark Theme**: Beautiful, responsive layout with smooth transitions, curated color highlights, and modern typography.
- **Robust In-Memory Caching**: Minimizes network overhead by caching parsed feed data, with support for manual refreshing.

---

## 🛠️ Tech Stack

- **Backend**: Python, [Flask](https://flask.palletsprojects.com/)
- **Parsing**: [BeautifulSoup4](https://www.crummy.com/software/BeautifulSoup/) (HTML extractor), Standard XML Parser (`xml.etree.ElementTree`)
- **Frontend**: HTML5, Vanilla CSS3 (Custom Variables, Flexbox/Grid, Dark Theme, Progress animations), Vanilla JavaScript (ES6+)
- **Icons & Fonts**: Google Fonts (Inter, Outfit), Google Symbols

---

## 📂 Project Structure

```text
bigquery-release-notes/
├── app.py                  # Flask backend & Feed parsers
├── requirements.txt        # Python dependency list
├── templates/
│   └── index.html          # Main HTML structure & layouts
└── static/
    ├── css/
    │   └── style.css       # Core stylesheets & dark design tokens
    └── js/
        └── app.js          # Client-side search, filtering, composer, and events
```

---

## ⚙️ Quick Start

### 1. Clone & Navigate to Project
```bash
git clone https://github.com/TRSDtech/swamydass--event-talks-app.git bigquery-release-notes
cd bigquery-release-notes
```

### 2. Set Up Virtual Environment
```bash
# Create virtual environment
python3 -m venv venv

# Activate virtual environment
source venv/bin/activate
```

### 3. Install Dependencies
```bash
pip install -r requirements.txt
```

### 4. Run the Application
```bash
python app.py
```

### 5. Access the Web App
Open your web browser and navigate to:
```text
http://127.0.0.1:5001
```

---

## ⚙️ Development Details

### Backend API (`app.py`)
- **`GET /`**: Renders the main dashboard template.
- **`GET /api/releases?refresh=true/false`**: Fetches, parses, and returns the list of updates in JSON format. The `refresh=true` query parameter forces an immediate bypass of the cache to fetch the fresh GCP XML feed.

---

## 📄 License
This project is open-source and available under the MIT License.
