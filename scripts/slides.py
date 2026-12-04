"""Package the published Quarto decks and the local files they reference."""
from html.parser import HTMLParser
import hashlib
import re
import shutil
from urllib.parse import unquote, urlsplit

STYLESHEET_URL = re.compile(r"""(?:url\(\s*['"]?([^)'"]+)|@import\s*['"]([^'"]+))""")
# Some self-contained decks load a local KaTeX fallback and swap still frames
# using script literals instead of HTML attributes.
SCRIPT_ASSET = re.compile(r"""['"](assets/[\w./-]+\.(?:css|js|png|gif|svg|webp))['"]""")
SPEAKER_NOTES = re.compile(r'<aside\b[^>]*\bclass="notes"[^>]*>.*?</aside>', re.S)
PRIVATE_REFERENCE = re.compile(r'/Users/|file:///|127\.0\.0\.1:|localhost:')
ALLOWED_ASSETS = {
    '.css', '.js', '.html', '.svg', '.png', '.jpg', '.jpeg', '.webp',
    '.gif', '.avif', '.ico', '.woff', '.woff2', '.ttf', '.eot', '.otf',
    '.mp4', '.webm', '.mov', '.m4v', '.txt', '.map',
}


def digest(path):
    hasher = hashlib.sha256()
    with path.open('rb') as source:
        for chunk in iter(lambda: source.read(1024 ** 2), b''):
            hasher.update(chunk)
    return hasher.hexdigest()


def css_urls(text):
    return (next(part.strip() for part in match.groups() if part)
            for match in STYLESHEET_URL.finditer(text))


class References(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
        self.inside_style = False
        self.inside_script = False

    def handle_starttag(self, tag, attrs):
        self.inside_style = self.inside_style or tag == 'style'
        self.inside_script = self.inside_script or tag == 'script'
        for name, value in attrs:
            if name in {'src', 'href', 'data-src', 'poster', 'xlink:href', 'data-still-source'} and value:
                self.links.append(value)
            elif name == 'style' and value:
                self.links.extend(css_urls(value))

    def handle_endtag(self, tag):
        if tag == 'style':
            self.inside_style = False
        if tag == 'script':
            self.inside_script = False

    def handle_data(self, data):
        if self.inside_style:
            self.links.extend(css_urls(data))
        if self.inside_script:
            self.links.extend(SCRIPT_ASSET.findall(data))


def references(path, body):
    if path.suffix.lower() == '.css':
        return tuple(css_urls(body))
    parser = References()
    parser.feed(body)
    return parser.links


def relative_target(path, url, chapter):
    parts = urlsplit(url)
    if parts.scheme or parts.netloc or not parts.path:
        return None
    source = (path.parent / unquote(parts.path)).resolve()
    if not source.is_relative_to(chapter):
        raise ValueError(f'{path.name} references a file outside its chapter: {url}')
    if not source.is_file() or source.suffix.lower() not in ALLOWED_ASSETS:
        raise ValueError(f'{path.name} references a missing or unsupported file: {url}')
    return source


def copy_deck(source, destination):
    chapter = source.parent
    pending = [source]
    visited = set()
    while pending:
        path = pending.pop()
        if path in visited:
            continue
        visited.add(path)
        target = destination / path.relative_to(chapter)
        target.parent.mkdir(parents=True, exist_ok=True)
        if path.suffix.lower() in {'.html', '.css', '.svg'}:
            body = path.read_text()
            if path.suffix.lower() == '.html':
                body = SPEAKER_NOTES.sub('', body)
                if PRIVATE_REFERENCE.search(body):
                    raise ValueError(f'Local reference in {path.name}')
            target.write_text(body)
            pending.extend(candidate for url in references(path, body)
                           if (candidate := relative_target(path, url, chapter)))
        else:
            shutil.copyfile(path, target)

    # Preserve adjacent license notices for referenced libraries.
    for directory in {path.parent for path in visited}:
        for path in directory.iterdir():
            if path.is_file() and re.fullmatch(r'(?:LICENSE|COPYING|NOTICE)(?:\.[a-z]+)?', path.name, re.I):
                shutil.copyfile(path, destination / path.relative_to(chapter))
