"""Local dev server that tells the browser never to cache, so edits show on a plain reload.
It also accepts POST /positions from the page and writes positions.json (where characters have
been dragged to). It only listens on this machine, since it can write that one file.

    python3 tools/serve.py        # http://localhost:8000
    python3 tools/serve.py 8080
"""
import functools
import http.server
import json
import pathlib
import sys

MAX_BODY = 100_000


class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def do_POST(self):
        if self.path != '/positions':
            self.send_error(404)
            return
        try:
            length = int(self.headers.get('Content-Length', 0))
            if not 0 < length <= MAX_BODY:
                raise ValueError('bad length')
            data = json.loads(self.rfile.read(length))
            ok = isinstance(data, dict) and all(
                isinstance(k, str) and isinstance(v, list) and len(v) == 2
                and all(isinstance(n, (int, float)) for n in v)
                for k, v in data.items())
            if not ok:
                raise ValueError('expected {id: [x, y]}')
        except (ValueError, json.JSONDecodeError) as err:
            self.send_error(400, str(err))
            return
        (root / 'positions.json').write_text(json.dumps(data, indent=2, sort_keys=True) + '\n')
        self.send_response(204)
        self.end_headers()


port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
root = pathlib.Path(__file__).resolve().parent.parent
handler = functools.partial(NoCache, directory=str(root))
print(f'Serving {root} at http://localhost:{port}')
http.server.ThreadingHTTPServer(('127.0.0.1', port), handler).serve_forever()
