# Local dev server: like `python3 -m http.server`, but tells the browser not to
# keep copies (Cache-Control: no-store), so edits always show up and a file that
# was mid-save or mid-sync is never kept. Usage: python3 tools/serve.py [port] [bind address]
# (tools/smoke.mjs runs it on 127.0.0.1.)
import http.server, os, sys

class NoStore(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

class Server(http.server.ThreadingHTTPServer):
    # The default queue (5) can drop connections when a sound set's 20-30 files are fetched at once.
    request_queue_size = 64

port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
host = sys.argv[2] if len(sys.argv) > 2 else '0.0.0.0'
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
print(f'Serving Fretboard Lab on http://localhost:{port}' + (' (and your Wi-Fi address)' if host == '0.0.0.0' else '') + ' with no caching')
Server((host, port), NoStore).serve_forever()
