"""Run separately with Playwright. Screenshots only contain the original demo."""
import os
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright, expect
from app import Server


def exercise(browser, pdf=None):
    with Server(("127.0.0.1", 0), pdf) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        base = f"http://127.0.0.1:{server.server_port}"
        teacher = browser.new_page(viewport={"width": 1440, "height": 950})
        student = browser.new_page(viewport={"width": 390, "height": 844})
        errors = []
        for page in (teacher, student):
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.set_default_timeout(7000)
        teacher.goto(base)
        with teacher.expect_popup() as opened:
            teacher.locator("#invite").click()
        preview = opened.value
        expect(preview).to_have_url(base+"/eleve")
        preview.close()
        student.goto(base+"/eleve")
        expect(teacher.locator('#people')).not_to_have_text('0 en ligne')
        if pdf:
            teacher.locator("#page").select_option("4")
            expect(student.locator("#stage img")).to_have_attribute("src", "/slide/4")
            student.wait_for_function("document.querySelector('#stage img').naturalWidth > 0")
        else:
            for number in ("2", "3", "4", "1"):
                teacher.locator("#page").select_option(number)
                expect(student.locator("#page")).to_have_value(number)
                for page in (teacher, student):
                    assert page.locator(".sheet p").bounding_box()["height"] > 0
                    assert page.evaluate("""document.querySelector('.sheet p').getBoundingClientRect().bottom
                        <= document.querySelector('.sheet footer').getBoundingClientRect().top"""), number
        student.locator("#zoom").click()
        student.locator("#exit").click()
        student.locator(".choice").nth(1).click()
        expect(teacher.locator(".metric b").nth(1)).to_have_text("1")
        student.fill("textarea", "Comment distinguer un impact d’une dépendance ?")
        student.locator("form button").click()
        expect(teacher.locator("article")).to_have_count(1)
        if not pdf:
            expect(student.locator('#toast')).to_be_hidden()
            teacher.screenshot(path="docs/professeur.png", full_page=True)
            student.screenshot(path="docs/etudiant.png", full_page=True)
        teacher.locator("article button").click()
        teacher.locator(".launch button").click()
        student.locator(".option").first.click()
        teacher.locator("[data-action=review]").click()
        expect(student.locator(".correct")).to_have_count(1)
        teacher.get_by_text("Revoter").click()
        expect(student.locator('#quiz')).to_contain_text('TOUR 2')
        student.locator('.option').first.click()
        teacher.locator("[data-action=review]").click()
        expect(student.get_by_text("Bonne réponse !")).to_be_visible()
        expect(teacher.locator("#quiz")).to_contain_text("Tour 2 : 1/1")
        teacher.locator("[data-action=close]").click()
        teacher.locator("#next").click()
        expect(student.locator("#page")).to_have_value("5" if pdf else "2")
        teacher.locator("#prev").click()
        expect(student.locator(".selected")).to_have_count(1)
        for page in (teacher, student):
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            page.close()
        assert not errors, errors
        server.shutdown()
        print("OK", pdf or "demo")


if __name__ == "__main__":
    with sync_playwright() as play:
        browser = play.chromium.launch(channel=os.getenv("BROWSER_CHANNEL") or None)
        exercise(browser)
        if Path("requirements/assignment.pdf").is_file():
            exercise(browser, "requirements/assignment.pdf")
        browser.close()