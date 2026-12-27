"""Optional smoke test using Playwright for Python and a running local game.
Run python3 tools/playthrough.py http://127.0.0.1:8771/ in an isolated browser.
"""
import re
import sys

from playwright.sync_api import sync_playwright


def play(browser, url, detour=False):
    page = browser.new_page(viewport={"width": 1280, "height": 720})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(20000)
    page.goto(url)

    def choose(*names):
        for name in names:
            page.get_by_role("button", name=re.compile(name)).click()

    page.get_by_role("textbox").fill("Ari")
    choose("That’s me", "Who’s covering", "Take my badge", "Thanks, Wick",
           "Enter Codebase", "Thanks, Okafor")
    if detour:
        choose("wander a bit", "Desk duck", "Back to room", "Codebase M", "^Kitchen$", "Go there")
    else:
        choose("Join them for breakfast")
    assert page.get_by_role("button", name=re.compile("Hear Jo")).count() == 0
    choose("Wick · Kitchen", "^Sit with Wick$", "Talk to Pim", "Walk with Pim",
           "Pim’s locker", "Look inside", "See it at home", "Tuck away" if detour else "Pin it up")
    page.reload()
    choose("^Keepsakes$")
    for gift, pinned in [("Wick’s place card", False), ("Pim’s paper house", not detour)]:
        assert page.get_by_role("button", name=gift).get_attribute("aria-pressed") == str(pinned).lower()
    choose("Done", "^Sleep$", "Stay up", "^Sleep$", "Sleep until morning")
    page.get_by_text("Sol 02").wait_for()
    page.reload()
    choose("Answer Pim")
    page.get_by_text(re.compile("better view" if detour else "a smaller one")).first.wait_for()
    choose("See you later")
    page.reload()
    choose("^Codebase$")
    if detour:
        choose("Codebase M", "^Power$", "Go there", "^Meter$", "Call them over",
               "Hear Marcus", "Hear Jo", "Step away", "Walk to Oxygen")
    choose("Perfect AI P")
    page.locator(".op-phbar").get_by_text("Sol 02").wait_for()
    page.get_by_text(re.compile("Pim put you in his model" if detour else "smallest size of pencil")).wait_for()
    assert not errors, errors
    page.close()


if __name__ == "__main__":
    address = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8771/"
    with sync_playwright() as driver:
        chromium = driver.chromium.launch(channel=sys.argv[2] if len(sys.argv)>2 else None)
        for detour in (False, True):
            play(chromium, address, detour)
        chromium.close()
