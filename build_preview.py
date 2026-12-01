# Makes a single-file copy of the site
import pathlib, re
w = pathlib.Path(__file__).parent / "web"
h = (w / "index.html").read_text()
h = h.replace('<link rel="stylesheet" href="css/styles.css">', "<style>" + (w / "css/styles.css").read_text() + "</style>")
h = re.sub(r'<script src="(js/\w+\.js)"></script>', lambda m: "<script>" + (w / m[1]).read_text() + "</script>", h)
(w.parent / "water-quality-demo.html").write_text(h)
