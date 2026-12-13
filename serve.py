# Preview server for the game on this computer only (not part of the game, do not upload it).
# It is Python's normal file server, plus "no-cache": the browser must ask for newer files every time,
# so it never mixes old saved copies with new ones.
import functools
import http.server
import os


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


folder = os.path.join(os.path.dirname(os.path.abspath(__file__)), "game")
handler = functools.partial(NoCacheHandler, directory=folder)
http.server.ThreadingHTTPServer(("127.0.0.1", 8765), handler).serve_forever()
