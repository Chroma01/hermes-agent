"""LAURI-PATCH(SEGMENT-IDENTITY) v2: the carry must survive the UNIQUE title collision.

v1 handed the parent's exact title to the reset child while the parent row still held it; the
``idx_sessions_title_unique`` index refused the write and the patch's ``contextlib.suppress``
swallowed the IntegrityError mid-block — so the title, its provenance and the pin never moved,
and the child was named by the auto-titler from the next typed word (observed live 19.12.2026:
"Jatka." instead of the series name, pin stranded on the sealed parent).
"""
import datetime as dt
import sqlite3
import sys
import types
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from gateway.session_local_recovery import _sealed_span_label, carry_session_identity


class FakeSessions:
    """Stands in for the persistence facade, reproducing ``idx_sessions_title_unique``."""

    def __init__(self, rows, refuse_parent_rename=False):
        self.rows = rows
        self.refuse_parent_rename = refuse_parent_rename

    def get(self, sid):
        row = self.rows.get(sid)
        return types.SimpleNamespace(**row) if row else None

    def _clash(self, sid, title):
        for oid, row in self.rows.items():
            if oid != sid and row["title"] == title:
                raise sqlite3.IntegrityError("UNIQUE constraint failed: sessions.title")

    def set_title(self, sid, title):
        if self.refuse_parent_rename and sid == "parent" and self.rows["parent"]["title"] != title:
            raise PermissionError("refusal: parent row sealed")
        self._clash(sid, title)
        self.rows[sid]["title"] = title
        self.rows[sid]["title_source"] = "user"
        return True

    def set_title_source(self, sid, source):
        self.rows[sid]["title_source"] = source
        return True

    def get_title_source(self, sid):
        return self.rows[sid].get("title_source")

    def set_pinned(self, sid, pinned):
        self.rows[sid]["pinned"] = bool(pinned)
        return True


def _ts(y, mo, d, hh=0, mi=0):
    return dt.datetime(y, mo, d, hh, mi).timestamp()


def _carry(sessions):
    carry_session_identity(None, types.SimpleNamespace(sessions=sessions), "parent", "child")


class CarryTitleTest(unittest.TestCase):
    def setUp(self):
        self.rows = {
            "parent": dict(title="🎯 Hintaseuranta", title_source="user", pinned=True,
                           started_at=_ts(2026, 12, 17, 13, 5), ended_at=_ts(2026, 12, 19, 17, 31),
                           last_activity_at=_ts(2026, 12, 19, 17, 31)),
            "child": dict(title="Jatka.", title_source="derived", pinned=False,
                          started_at=_ts(2026, 12, 19, 17, 32), ended_at=None, last_activity_at=None),
        }

    def test_identity_moves_despite_unique_title(self):
        sessions = FakeSessions(self.rows)
        _carry(sessions)
        self.assertEqual(self.rows["child"]["title"], "🎯 Hintaseuranta")
        self.assertEqual(self.rows["child"]["title_source"], "user")
        self.assertTrue(self.rows["child"]["pinned"])
        self.assertFalse(self.rows["parent"]["pinned"])
        self.assertEqual(self.rows["parent"]["title"], "🎯 Hintaseuranta \u2014 17.\u201319.12.")

    def test_unnamed_parent_is_a_noop(self):
        self.rows["parent"]["title"] = None
        sessions = FakeSessions(self.rows)
        _carry(sessions)
        self.assertEqual(self.rows["child"]["title"], "Jatka.")
        self.assertTrue(self.rows["parent"]["pinned"])

    def test_unpinned_parent_moves_title_but_not_pin(self):
        self.rows["parent"]["pinned"] = False
        sessions = FakeSessions(self.rows)
        _carry(sessions)
        self.assertEqual(self.rows["child"]["title"], "🎯 Hintaseuranta")
        self.assertFalse(self.rows["child"]["pinned"])

    def test_refused_parent_release_degrades_gracefully(self):
        # If the parent cannot be re-labelled, the child's write still collides; the whole carry
        # must stay best-effort — no exception escapes into a committed reset.
        sessions = FakeSessions(self.rows, refuse_parent_rename=True)
        _carry(sessions)  # must not raise
        self.assertEqual(self.rows["parent"]["title"], "🎯 Hintaseuranta")


class SpanLabelTest(unittest.TestCase):
    def _label(self, a, b):
        parent = types.SimpleNamespace(started_at=dt.datetime(*a).timestamp(),
                                       ended_at=dt.datetime(*b).timestamp(), last_activity_at=None)
        return _sealed_span_label(parent)

    def test_same_month(self):
        self.assertEqual(self._label((2026, 12, 10), (2026, 12, 16)), "10.\u201316.12.")

    def test_same_day(self):
        self.assertEqual(self._label((2026, 12, 16), (2026, 12, 16)), "16.12.")

    def test_cross_month(self):
        self.assertEqual(self._label((2026, 11, 29), (2026, 12, 2)), "29.11.\u20132.12.")

    def test_cross_year(self):
        self.assertEqual(self._label((2026, 12, 30), (2027, 1, 2)), "30.12.2026.\u20132.1.2027.")


if __name__ == "__main__":
    unittest.main(verbosity=2)
