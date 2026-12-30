"""Plays all three mornings through the real buttons. Optional: needs Playwright, and a running local game.

    python3 tools/playthrough.py http://127.0.0.1:8771/ [chromium] [--out DIR] [--script FILE] [--flat] [--size 1440x900] [--detour | --guided]

It never looks for a caption, so it keeps working whatever the script says. --script plays another copy of the workbook,
--out saves a screenshot and every word that reached the screen (transcript.txt), --detour skips everything skippable.
--guided follows Perfect AI from the first morning to the return visit.
"""
import argparse
import json
import pathlib
import re

from playwright.sync_api import sync_playwright

KEY = "wcib.companions.1"
GL = ["--use-angle=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"]
WATCH = r"""(() => {
  const seen = new Set(), say = (kind, text) => {
    text = (text || '').trim().replace(/\s+/g, ' ');
    const id = kind + text.toLowerCase().replace(/[^\p{L}\p{N}§]/gu, '');
    if (text && !seen.has(id)) { seen.add(id); console.log('SEEN ' + kind + ' :: ' + text); }
  };
  addEventListener('DOMContentLoaded', () => setInterval(() => {
    for (const e of document.querySelectorAll('.op-coach p')) say('Sana', e.innerText);
    for (const e of document.querySelectorAll('.look-card')) say('object', e.innerText);
    for (const e of document.querySelectorAll('.ai-card')) say('Perfect AI', e.innerText);
    for (const e of document.querySelectorAll('.sol-deck')) say('title', e.innerText);
    for (const e of document.querySelectorAll('.speech')) {
      say('speech', e.querySelector('.speech-name')?.innerText + ': ' + e.querySelector('p[aria-label]')?.getAttribute('aria-label'));
    }
    for (const e of document.querySelectorAll('.speech-replies button')) say('your reply', e.innerText);
    for (const e of document.querySelectorAll('.op-slip')) say('overheard', e.getAttribute('aria-label') || e.innerText);
    for (const e of document.querySelectorAll('.op-note, .sol-phone')) say('note', e.innerText);
    for (const e of document.querySelectorAll('.op-home-id')) say('home', e.innerText);
    for (const e of document.querySelectorAll('.pai-read')) say('phone', e.innerText);
    for (const e of document.querySelectorAll('.pai-dm')) say('private message', e.innerText);
    for (const e of document.querySelectorAll('.op-live')) say('action', e.textContent);
  }, 120));
})()"""


class Game:
    def __init__(self, page, out):
        self.page, self.out, self.log, self.n = page, out, [], 0
        page.on("console", lambda m: self.log.append(m.text[5:]) if m.text.startswith("SEEN ") else None)

    def mark(self, text):
        self.log.append("--- " + text)

    def shot(self, name):
        self.n += 1
        if self.out:
            self.page.mouse.move(3, 3)
            self.page.screenshot(path=self.out / f"{self.n:02d}-{name}.png", timeout=120000)

    def wait(self, ms):
        self.page.wait_for_timeout(ms)

    def click(self, selector):
        self.page.locator(selector).first.click()
        self.wait(450)

    def press(self, selector):
        """For people and props, which can be walking."""
        self.page.locator(selector).first.dispatch_event("click")
        self.wait(450)

    def state(self):
        return self.page.evaluate(f"JSON.parse(localStorage.getItem('{KEY}'))")

    def until(self, test, timeout=180000):
        self.page.wait_for_function(f"(() => {{const s = JSON.parse(localStorage.getItem('{KEY}') || '{{}}'); return {test}}})()",
                                    timeout=timeout, polling=400)

    def answer(self):
        """The first answer on the open speech, once it can be pressed."""
        button = ".op-layer .speech-replies:not([inert]) button"
        self.page.locator(button).first.wait_for()
        self.page.locator(button).first.click()
        self.wait(450)

    def wheels(self):
        self.shot("beam")
        for index in range(3):
            assert "torch" not in self.state()["memories"]
            self.click(".op-hub")
            self.page.wait_for_function("n => document.querySelectorAll('.op-checked').length > n || !document.querySelector('.op-light')", arg=index)
        self.until("s.memories.includes('torch')")

    def follow(self, lead):
        card = f".ai-dock [data-lead='{lead}']"
        # A slow capture can outlast the expanded hint. Reopen it as a player would.
        folded = self.page.locator(".ai-dock .ai-peek")
        self.page.locator(card).or_(folded).first.wait_for(timeout=45000)
        if folded.is_visible():
            folded.click()
        self.page.locator(card).wait_for(timeout=45000)
        self.wait(800)
        self.shot(lead)
        if folded.is_visible():
            folded.click()
        self.click(card + " .ai-follow")

    def expedition(self):
        self.click(".mr-guide")
        self.page.locator(".op-glint").wait_for()
        self.shot("search")
        self.click(".op-glint")
        self.page.locator(".mr-recovered").wait_for()
        self.shot("find")
        self.click(".mr-entry .op-primary")
        self.page.locator(".op-return").wait_for()

    def briefing(self, memory, steps):
        for step in range(steps):
            self.page.locator(".op-layer .speech-replies button").first.wait_for()
            self.wait(1400)
            self.shot(f"{memory}-{step + 1}")
            self.answer()
        self.until(f"s.memories.includes('{memory}')")

    def home(self):
        self.click(".op-return")
        self.page.locator(".op-home-exit").wait_for()

    def sleep(self, sol):
        self.click(".op-rest")
        self.click(".op-home .op-note .op-primary")
        self.until(f"s.sol === {sol}")
        self.wait(1700)

    def map_to(self, room):
        self.page.keyboard.press("m")
        self.page.locator(".op-pin").first.wait_for()
        order = self.page.evaluate("async () => Object.keys((await import('./js/sim.js')).rooms)")
        pin = self.page.locator(".op-pin").nth(order.index(room))
        if pin.get_attribute("aria-pressed") != "true":
            pin.click()
        self.click(".op-mapfoot .op-primary")


def play(page, out, detour, guided=False):
    g = Game(page, out)
    g.mark("Sol 1: waking up")
    g.wait(1500)
    g.shot("title")
    page.locator("#arrive-name").fill("Ari")
    g.click(".sol-form button[type=submit]")
    for i in range(3):
        page.locator(f".sol-cabin[data-beat={['wake', 'badge', 'leave'][i]}] .speech-replies button").first.wait_for()
        g.wait(1300)
        g.shot(f"wake-{i + 1}")
        g.click(".sol-cards .speech-replies button")
    if guided:
        g.follow("welcome")
    elif not detour:
        g.click(".sol-phone")
        g.wait(1500)
        g.shot("field-unit")
        g.click(".sol-cards .sol-next")
    if not guided:
        g.click(".sol-door")
    g.mark("Sol 1: Codebase")
    page.locator(".op-layer .speech-replies button").first.wait_for()
    g.wait(1000)
    g.answer()
    g.wait(1500)
    g.shot("coffee")
    if guided:
        g.click(".op-layer .speech-replies .op-sub")
        g.follow("wick")
    else:
        g.answer()
    g.mark("Sol 1: Kitchen")
    g.wait(6500 if detour else 23000)
    g.shot("kitchen")
    g.click(".op-goal")
    g.answer()
    g.wait(5000 if detour else 14000)
    g.shot("seat")
    assert g.state()["sat"], "sat with Wick"
    page.locator('.op-room > [data-print="pair"]').wait_for()
    if guided:
        g.follow("pim")
        g.answer()
        g.follow("together")
        page.locator(".look-card[data-item=locker]").wait_for()
        assert not page.locator(".op[data-panel]").count()
        g.shot("inspect-locker")
        g.click(".look-action")
        g.click(".op-layer .speech-replies button:not(.op-primary)")
        g.follow("outing")
        g.click(".op-mapfoot .op-primary")
        g.follow("light")
        g.answer()
        g.wheels()
        g.answer()
        g.expedition()
        assert g.state()["field"]["bag"]["glass"] == 1
        assert "trip:pim" in g.state()["memories"]
        g.follow("unpack")
        g.click(".op-tray .op-primary")
        assert g.state()["field"]["stand"] == "glass"
    elif not detour:
        g.press("[data-person=pim]")
        g.answer()
        g.mark("Sol 1: Crew quarters")
        g.wait(6000)
        g.press("[data-object=locker]")
        g.click(".look-action")
        g.wait(1200)
        g.shot("model")
        g.click(".op-layer .speech-replies button:not(.op-primary)")
        g.mark("Sol 1: the player wanders into the Rover bay")
        g.map_to("rover-bay")
        g.wait(7000)
        g.shot("repair")
        g.press("[data-person=sana]")
        page.locator(".op-layer .speech-replies button").first.wait_for()
        g.wait(2000)
        g.shot("repair-talk")
        g.answer()
        g.wheels()
        g.click(".op-layer .speech-replies:not([inert]) .op-sub")
        g.until("s.memories.includes('torch')")
    g.mark("Sol 1: home, then sleep")
    if not guided:
        g.home()
    for _ in range(2):
        if page.locator(".op-tray .op-primary").count():
            g.click(".op-tray .op-primary")
    if page.locator(".op-signal").is_visible():
        g.click(".op-signal")
        g.wait(2600)
        assert g.state()["signalled"]
        g.shot("goodnight")
    if guided:
        g.follow("knock")
        g.click(".op-home .op-note .op-primary")
    else:
        g.sleep(2)
    g.mark("Sol 2: a visitor")
    page.locator(".op-welcome").wait_for()
    g.click(".op-welcome")
    page.locator(".op-home .speech-replies button").first.wait_for()
    g.wait(2500)
    g.shot("visit")
    g.click(".op-home .speech-replies button")
    g.mark("Sol 2: Codebase")
    if guided:
        g.follow("news")
    else:
        g.click(".op-home-exit")
    g.briefing("news", 2)
    assert g.state()["noticeSol"] == 2 and "honest" not in g.state()["memories"]
    assert not page.locator(".op-save-seat").count(), "seat offered before the third morning"
    g.mark("Sol 2: Kitchen")
    if detour:
        g.wait(1200)
    else:
        g.wait(6000)
        g.shot("blame")
        g.until("s.cupSeen === true")
        g.wait(3500)
        page.locator('.op-room > [data-print="tea"]').wait_for()
        g.shot("cup-taken")
    if guided:
        assert "windows" in g.state()["memories"]
        g.follow("outside")
        g.click(".op-mapfoot .op-primary")
        g.follow("depart")
        g.click(".look-action")
        g.expedition()
        g.click(".op-exhibit")
        g.click(".op-specimen .op-sub")
        assert len(g.state()["field"]["case"]) == 1
        g.home()
        g.follow("night")
        g.click(".op-home .op-note .op-primary")
        g.until("s.sol === 3")
        g.wait(1700)
    else:
        g.home()
        g.sleep(3)
    g.shot("countdown")
    g.mark("Sol 3: Codebase")
    if guided:
        g.follow("honest")
    else:
        g.click(".op-home-exit")
    g.briefing("honest", 2)
    g.mark("Sol 3: Kitchen")
    g.wait(6500)
    wall = g.state()["wall"]
    g.until("s.place === 'saved'")
    assert not page.locator(".op-save-seat").count()
    g.mark("Wick calls Sana over")
    g.shot("signal")
    g.until("s.place === 'shared'", 240000)
    g.wait(2500)
    page.locator('.op-room > [data-print="together"]').wait_for()
    g.shot("shared")
    g.mark("later: back in the Kitchen")
    if guided:
        g.follow("update")
        page.locator(".pai-profile").wait_for()
        g.shot("sana-file")
        page.keyboard.press("Escape")
        g.home()
        g.click(".op-home-exit")
        g.follow("again")
    else:
        g.home()
        g.click(".op-home-exit")
        g.wait(1500)
        g.map_to("kitchen")
    g.until("s.habitSeen === true", 60000)
    g.shot("habit")
    assert g.state()["memories"].count("company") == 1 and g.state()["wall"] == wall
    assert not page.locator(".op-save-seat").count(), "the crew now set the place"
    assert page.locator(".op-place-card").count() == 1
    g.mark("later: the player opens Perfect AI")
    page.keyboard.press("p")
    g.wait(1500)
    g.shot("gossip")
    row = page.locator(".pai-row").nth(4)  # Sana
    row.click()
    g.wait(1500)
    g.shot("private-message")
    if guided:
        page.keyboard.press("Escape")
        g.home()
        g.click(".op-home .home-print")
        page.locator('.look-card [data-print="together"]').wait_for()
        g.shot("under-the-door")
        g.click(".op-home-exit")
        page.locator(".op-exchange[data-station]").wait_for()
        g.shot("on-air")
        g.map_to("meeting")
        page.locator(".station-display.on-air").wait_for()
        g.wait(1300)
        g.shot("studio")
    return g.log


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("url", nargs="?", default="http://127.0.0.1:8771/")
    parser.add_argument("channel", nargs="?")
    parser.add_argument("--out", type=pathlib.Path)
    parser.add_argument("--script", type=pathlib.Path)
    parser.add_argument("--flat", action="store_true")
    route = parser.add_mutually_exclusive_group()
    route.add_argument("--detour", action="store_true")
    route.add_argument("--guided", action="store_true")
    parser.add_argument("--size", default="1280x720")
    a = parser.parse_args()
    width, height = map(int, re.fullmatch(r"(\d+)x(\d+)", a.size).groups())
    if a.out:
        a.out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as driver:
        browser = driver.chromium.launch(channel=a.channel, args=GL)
        page = browser.new_page(viewport={"width": width, "height": height},
                                reduced_motion="reduce" if a.flat else "no-preference")
        page.set_default_timeout(90000)
        page.add_init_script(WATCH)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("response", lambda r: errors.append(f"{r.status} {r.url}") if r.status >= 400 else None)
        if a.script:
            body = a.script.read_bytes()
            page.route("**/docs/script/WORKBOOK.csv*", lambda route: route.fulfill(body=body, content_type="text/csv"))
        page.goto(a.url)
        log = play(page, a.out, a.detour, a.guided)
        if a.out:
            (a.out / "transcript.txt").write_text("\n".join(log))
        assert not errors, errors
        print("played to the last beat, no errors", json.dumps({"screens_of_text": len(log)}))
        browser.close()


if __name__ == "__main__":
    main()
