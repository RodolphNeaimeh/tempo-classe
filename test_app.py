import threading
import unittest
from concurrent.futures import ThreadPoolExecutor
from http.client import HTTPConnection
from pathlib import Path
import json

from app import Server
from classroom import Classroom


class Tests(unittest.TestCase):
    def setUp(self):
        self.room = Classroom(4, True)

    def act(self, action, value=None, teacher=False):
        self.room.change(teacher, "a", dict(version=self.room.version, action=action, value=value))

    def test_page_scope_and_privacy(self):
        self.act("signal", 1)
        self.act("signal", 2)
        self.act("ask", "Pourquoi ?")
        self.assertEqual(self.room.snapshot(True, "")["counts"], [0, 0, 1])
        self.assertNotIn("questions", self.room.snapshot(False, "b"))
        self.act("page", 2, True)
        self.assertIsNone(self.room.snapshot(False, "a")["signal"])
        self.assertEqual(self.room.snapshot(True, "")["questions"][0]["page"], 1)
        self.act("resolve", 0, True)
        self.assertFalse(self.room.snapshot(True, "")["questions"])

    def test_validation(self):
        for action, value in [("page", 2), ("ask", " "), ("ask", "a"*241), ("signal", True),
                              ("answer", 0), ("signal", -1), ("quiz", None)]:
            with self.assertRaises(ValueError):
                self.act(action, value)
        with self.assertRaises(ValueError):
            self.act("page", 5, True)
        self.act("page", 2, True)
        with self.assertRaises(ValueError):
            self.room.change(False, "a", dict(version=0, action="ask", value="late"))

    def test_revote(self):
        self.act("quiz", teacher=True)
        self.act("answer", 1)
        self.act("answer", 2)
        self.assertNotIn("correct", self.room.snapshot(False, "a"))
        self.act("review", teacher=True)
        self.assertEqual(self.room.snapshot(False, "a")["correct"], 2)
        self.act("quiz", teacher=True)
        self.act("answer", 0)
        self.act("review", teacher=True)
        self.assertEqual(self.room.snapshot(True, "")["scores"], [0, 1])

    def test_concurrent_class(self):
        with Server(("127.0.0.1", 0)) as server:
            threading.Thread(target=server.serve_forever, daemon=True).start()

            def post(i):
                client = HTTPConnection(*server.server_address, timeout=8)
                payload = dict(id=f"{i:032x}", action="signal", value=i % 3, version=0)
                client.request("POST", "/api", json.dumps(payload), {"Content-Type":"application/json"})
                response = client.getresponse()
                response.read()
                client.close()
                return response.status

            try:
                with ThreadPoolExecutor(30) as pool:
                    self.assertEqual(list(pool.map(post, range(30))), [200]*30)
                self.assertEqual(server.room.snapshot(True, "")["counts"], [10]*3)
            finally:
                server.shutdown()

    @unittest.skipUnless(Path("requirements/assignment.pdf").exists(), "Support privé absent")
    def test_all_pages(self):
        with Server(("127.0.0.1", 0), "requirements/assignment.pdf") as server:
            self.assertEqual(server.room.pages, 25)
            for page in range(1, 26):
                self.assertTrue(server.render(page).startswith(b"\x89PNG"))