"""Optional local browser checks. Only fictional demo values are used."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright


def exercise(browser, base, width):
    page = browser.new_page(viewport={"width": width, "height": 850})
    page.set_default_timeout(5000)
    failures = []
    page.on("pageerror", lambda error: failures.append(str(error)))

    def local_only(route):
        request = route.request
        if request.method == "GET" and request.url.startswith(base):
            route.continue_()
        else:
            failures.append(request.url)
            route.abort()

    page.route("**/*", local_only)
    page.goto(base)
    page.fill("#owner", "Demo")
    page.fill("#pin", "0000")
    page.click("#signin")
    page.click("#seed")
    assert page.is_disabled("#seed")
    assert page.locator("#stats b").all_text_contents() == ["3", "0", "0", "1"]
    edited = "Please check stock <sample> & reply."
    page.fill("#d-s2", edited)
    page.click("[data-approve=s1]")
    assert page.input_value("#d-s2") == edited
    page.click("[data-reject=s3]")
    assert page.input_value("#d-s2") == edited
    page.fill("#body", "price of milk?")
    page.click("#ingest")
    assert page.input_value("#d-s2") == edited
    page.fill("#d-m1", "   ")
    assert page.is_disabled("[data-approve=m1]")
    page.click("[data-approve=s2]")
    assert page.locator("#approved article p").last.inner_text() == edited
    assert page.input_value("#d-m1") == "   "
    assert page.is_disabled("[data-approve=m1]")
    assert page.locator("#stats b").all_text_contents() == ["1", "2", "1", "1"]
    page.click("summary")
    assert page.locator("#audit li").count() == 8
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.click("#signout")
    page.wait_for_selector("#login")
    assert not page.locator("#approved article").count()
    assert not failures, failures
    page.close()
    print(f"Passed at {width}px")


if __name__ == "__main__":
    root = str(Path(__file__).resolve().parents[1])
    handler = partial(SimpleHTTPRequestHandler, directory=root)
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as pw:
                browser = pw.chromium.launch(channel="chrome")
                for width in (320, 390, 1280):
                    exercise(browser, f"http://127.0.0.1:{server.server_port}/", width)
                browser.close()
        finally:
            server.shutdown()
