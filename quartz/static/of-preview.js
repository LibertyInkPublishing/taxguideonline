// Order forms page, phones and tablets: draw each PDF page at the full width of
// its preview box (mobile browsers ignore #view=FitH in an iframe).
(function () {
  var PDFJS = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/";
  var lib = null;

  function getLib() {
    if (!lib) {
      lib = import(PDFJS + "pdf.min.mjs").then(function (m) {
        m.GlobalWorkerOptions.workerSrc = PDFJS + "pdf.worker.min.mjs";
        return m;
      });
    }
    return lib;
  }

  function render(box, url) {
    box.dataset.state = "loading";
    getLib()
      .then(function (pdfjs) { return pdfjs.getDocument(url).promise; })
      .then(function (pdf) {
        var width = box.clientWidth;
        var ratio = Math.min(window.devicePixelRatio || 1, 2);
        var chain = Promise.resolve();
        for (var n = 1; n <= pdf.numPages; n++) {
          (function (n) {
            chain = chain.then(function () { return pdf.getPage(n); }).then(function (page) {
              var base = page.getViewport({ scale: 1 });
              var vp = page.getViewport({ scale: (width / base.width) * ratio });
              var canvas = document.createElement("canvas");
              canvas.width = Math.floor(vp.width);
              canvas.height = Math.floor(vp.height);
              canvas.setAttribute("aria-label", "Page " + n);
              box.appendChild(canvas);
              return page.render({ canvasContext: canvas.getContext("2d"), viewport: vp }).promise;
            });
          })(n);
        }
        return chain;
      })
      .then(function () { box.dataset.state = "done"; })
      .catch(function () {
        box.dataset.state = "error";
        box.innerHTML = '<p class="of-pages-msg">Preview not available. Use "Download now" to open the form.</p>';
      });
  }

  function setup() {
    if (document.body.dataset.slug !== "order-forms") return;
    if (!window.matchMedia("(max-width: 800px)").matches) return;
    var frames = document.querySelectorAll("iframe.of-preview");
    var io = "IntersectionObserver" in window
      ? new IntersectionObserver(function (entries) {
          entries.forEach(function (e) {
            if (e.isIntersecting) { io.unobserve(e.target); render(e.target, e.target.dataset.pdf); }
          });
        }, { rootMargin: "400px 0px" })
      : null;
    frames.forEach(function (frame) {
      var box = document.createElement("div");
      box.className = "of-pages";
      box.dataset.pdf = frame.getAttribute("src").split("#")[0];
      box.setAttribute("role", "region");
      box.setAttribute("aria-label", (frame.getAttribute("title") || "Order form") + " preview");
      box.tabIndex = 0;
      frame.replaceWith(box);
      if (io) io.observe(box); else render(box, box.dataset.pdf);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", setup);
  else setup();
  document.addEventListener("nav", setup);
})();
