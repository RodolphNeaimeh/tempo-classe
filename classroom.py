"""Session state. All operations are serialized by the HTTP handler."""
from collections import Counter
from time import monotonic

from lesson import lesson


class Classroom:
    def __init__(self, pages, sample):
        self.pages = pages
        self.sample = sample
        self.page = 1
        self.version = 0
        self.seen = {}
        self.signals = {}
        self.questions = []
        self.phase = "idle"
        self.rounds = []

    def change(self, teacher, student, data):
        if data.get("version") != self.version:
            raise ValueError("La séance a changé. Réessayez.")
        action, value = data.get("action"), data.get("value")
        if teacher:
            if action == "page" and type(value) is int and 1 <= value <= self.pages and self.phase == "idle":
                self.page = value
            elif action == "resolve" and type(value) is int and 0 <= value < len(self.questions):
                self.questions[value]["done"] = True
                return
            elif action == "quiz" and self.phase in ("idle", "review") and len(self.rounds) < 2:
                self.rounds.append({})
                self.phase = "vote"
            elif action == "review" and self.phase == "vote" and self.rounds[-1]:
                self.phase = "review"
            elif action == "close" and self.phase != "idle":
                self.phase, self.rounds = "idle", []
            else:
                raise ValueError("Action indisponible.")
            self.version += 1
        elif action == "signal" and type(value) is int and value in range(3):
            self.signals.setdefault(self.page, {})[student] = value
        elif action == "ask" and isinstance(value, str) and 0 < len(value.strip()) <= 240:
            self.questions.append(dict(id=len(self.questions), page=self.page, text=value.strip(), done=False))
        elif action == "answer" and self.phase == "vote" and type(value) is int and value in range(3):
            self.rounds[-1].setdefault(student, value)
        else:
            raise ValueError("Vérifiez votre réponse.")

    def snapshot(self, teacher, student):
        now = monotonic()
        self.seen = {k: t for k, t in self.seen.items() if now - t < 10}
        if not teacher:
            self.seen[student] = now
        votes = self.signals.get(self.page, {})
        title, prompt, choices, correct, explanation = lesson(self.page, self.sample, len(self.rounds))
        state = dict(page=self.page, pages=self.pages, sample=self.sample, version=self.version,
                     phase=self.phase, title=title, attempt=len(self.rounds))
        if teacher:
            count = Counter(votes.values())
            state.update(online=len(self.seen), counts=[count[i] for i in range(3)],
                         questions=[q for q in reversed(self.questions) if not q["done"]])
        else:
            state["signal"] = votes.get(student)
        if self.rounds:
            state.update(prompt=prompt, choices=choices, answer=self.rounds[-1].get(student))
            if teacher:
                state["results"] = [[list(r.values()).count(i) for i in range(3)] for r in self.rounds]
            if self.phase == "review":
                state.update(correct=correct, explanation=explanation)
                if teacher:
                    state['scores'] = [list(r.values()).count(lesson(self.page, self.sample, i)[3])
                                       for i, r in enumerate(self.rounds, 1)]
        return state