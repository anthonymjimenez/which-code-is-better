"""Optional smoke test using Playwright for Python and a running local game.
Run python3 tools/playthrough.py http://127.0.0.1:8771/ in an isolated browser.
"""
import re
import sys

from playwright.sync_api import sync_playwright


def play(browser, url, excursion=False):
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
           "Enter Codebase", "What happened", "Go to the Kitchen",
           "Hear Jo", "Hear Marcus", "Both sign")
    page.get_by_role("button", name=re.compile("Perfect AI · Crew quarters")).wait_for()
    if excursion:
        choose("Talk to Pim", "Ride with Pim", "Follow Pim", "Credit Pim", "framed your signature")
    else:
        choose("Perfect AI · Crew quarters")
    choose("Hear Marcus", "Hear Pim")
    page.reload()
    choose("Use signed log" if excursion else "Rewire together",
           "Perfect AI · Meeting room", "Hear Wick", "Hear Sana", "Party in kitchen",
           "Perfect AI · Power", "Hear Marcus", "Hear Jo", "Toast at 5:30",
           "Perfect AI · Codebase", "Hear Okafor", "Hear HAB")
    page.get_by_text(re.compile("who hired Pim" if excursion else "new apprentice")).wait_for()
    choose("Read together", "still saving", "Sit with Wick")
    page.get_by_role("button", name="Talk to Wick").wait_for()
    assert not errors, errors
    page.close()


if __name__ == "__main__":
    address = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8771/"
    with sync_playwright() as driver:
        chromium = driver.chromium.launch()
        for detour in (False, True):
            play(chromium, address, detour)
        chromium.close()
