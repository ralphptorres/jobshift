import http.server
import socketserver
from pathlib import Path

PORT = 8000
DOCS = Path(__file__).parent.parent / "docs"

if __name__ == "__main__":
    handler = lambda *a, **kw: http.server.SimpleHTTPRequestHandler(*a, directory=str(DOCS), **kw)
    with socketserver.TCPServer(("", PORT), handler) as httpd:
        print(f"serving {DOCS} at http://localhost:{PORT}")
        httpd.serve_forever()
