"""Export launch art with the same local lettering and crew prints as the title screen."""
from pathlib import Path

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with sync_playwright() as driver:
    browser = driver.chromium.launch(channel="chrome")
    page = browser.new_page()
    for path in (root / "creative/keyart").glob("keyart-*.png"):
        dims = path.stem.split("-")[-1].split("x")
        width, height = int(dims[0]), int(dims[-1])
        page.set_viewport_size({"width": width, "height": height})
        page.goto(Path(__file__).with_suffix(".html").as_uri())
        page.evaluate("document.fonts.ready")
        assert page.evaluate("Array.from(document.images).every(img => img.naturalWidth>0)")
        page.screenshot(path=path)
    browser.close()
