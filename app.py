import urllib.request
import xml.etree.ElementTree as ET
from flask import Flask, jsonify, render_template, request
import logging
from bs4 import BeautifulSoup

app = Flask(__name__)
logging.basicConfig(level=logging.INFO)

# In-memory cache
cache = {
    "data": None
}

def fetch_and_parse_releases():
    url = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'})
    
    with urllib.request.urlopen(req) as response:
        xml_data = response.read()
    
    root = ET.fromstring(xml_data)
    ns = {'atom': 'http://www.w3.org/2005/Atom'}
    
    updates = []
    for entry in root.findall('atom:entry', ns):
        date_str = entry.find('atom:title', ns).text
        updated_str = entry.find('atom:updated', ns).text
        
        # Link resolution
        link_elem = entry.find("atom:link[@rel='alternate']", ns)
        if link_elem is None:
            link_elem = entry.find("atom:link", ns)
        link = link_elem.attrib.get('href') if link_elem is not None else ''
        
        content_elem = entry.find('atom:content', ns)
        content_html = content_elem.text if content_elem is not None else ''
        
        # Parse the HTML content to extract individual updates
        soup = BeautifulSoup(content_html, 'html.parser')
        
        current_type = "Update"
        current_paragraphs = []
        
        for child in soup.children:
            if child.name == 'h3':
                if current_paragraphs:
                    # Clean and compile elements
                    html_content = "".join(str(p) for p in current_paragraphs).strip()
                    text_content = " ".join(p.get_text() for p in current_paragraphs).strip()
                    updates.append({
                        'date': date_str,
                        'updated': updated_str,
                        'link': link,
                        'type': current_type,
                        'content': html_content,
                        'text': text_content
                    })
                    current_paragraphs = []
                current_type = child.get_text().strip()
            elif child.name in ['p', 'ul', 'ol', 'pre']:
                current_paragraphs.append(child)
        
        if current_paragraphs:
            html_content = "".join(str(p) for p in current_paragraphs).strip()
            text_content = " ".join(p.get_text() for p in current_paragraphs).strip()
            updates.append({
                'date': date_str,
                'updated': updated_str,
                'link': link,
                'type': current_type,
                'content': html_content,
                'text': text_content
            })
            
    return updates

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/releases')
def get_releases():
    force_refresh = request.args.get('refresh', 'false').lower() == 'true'
    
    if force_refresh or cache["data"] is None:
        try:
            logging.info("Fetching and parsing release notes...")
            cache["data"] = fetch_and_parse_releases()
        except Exception as e:
            logging.error(f"Error fetching release notes: {e}")
            if cache["data"] is not None:
                return jsonify({
                    "status": "warning",
                    "message": f"Failed to refresh. Showing cached data. Error: {str(e)}",
                    "updates": cache["data"]
                }), 200
            return jsonify({
                "status": "error",
                "message": f"Failed to fetch release notes: {str(e)}"
            }), 500
            
    return jsonify({
        "status": "success",
        "updates": cache["data"]
    })

if __name__ == '__main__':
    app.run(debug=True, host='127.0.0.1', port=5001)
