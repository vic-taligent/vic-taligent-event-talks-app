import html
import re
from flask import Flask, jsonify, render_template
import requests
import xml.etree.ElementTree as ET

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
ATOM_NS = "{http://www.w3.org/2005/Atom}"


def strip_html(raw_html: str) -> str:
    """Return a plain-text version of an HTML string (best-effort)."""
    text = re.sub(r"<[^>]+>", " ", raw_html)
    text = html.unescape(text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/releases")
def get_releases():
    try:
        resp = requests.get(FEED_URL, timeout=15)
        resp.raise_for_status()
    except requests.RequestException as exc:
        return jsonify({"error": f"Failed to fetch feed: {exc}"}), 502

    root = ET.fromstring(resp.content)
    entries = []
    for entry in root.findall(f"{ATOM_NS}entry"):
        title = entry.findtext(f"{ATOM_NS}title", "")
        updated = entry.findtext(f"{ATOM_NS}updated", "")
        link_el = entry.find(f"{ATOM_NS}link[@rel='alternate']")
        link = link_el.attrib.get("href", "") if link_el is not None else ""
        content_html = entry.findtext(f"{ATOM_NS}content", "")

        # Build a short plain-text summary for tweet composition
        plain = strip_html(content_html)
        summary = (plain[:220] + "…") if len(plain) > 220 else plain

        entries.append(
            {
                "title": title,
                "updated": updated,
                "link": link,
                "content_html": content_html,
                "summary": summary,
            }
        )

    return jsonify({"entries": entries})


if __name__ == "__main__":
    app.run(debug=True, port=5000)
