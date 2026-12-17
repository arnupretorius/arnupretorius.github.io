// ─────────────────────────────────────────────────────────────────────────────
//  CV template. Content comes from src/data/cv.yaml, the same file the
//  website's /cv page reads. Build with `npm run cv:pdf`.
// ─────────────────────────────────────────────────────────────────────────────

#let cv = yaml("../src/data/cv.yaml")
#let site = sys.inputs.at("site", default: "arnupretorius.github.io")
#let updated = sys.inputs.at("updated", default: "")

#let ink = rgb("#1c1b16")
#let gold = rgb("#8c620e")
#let moss = rgb("#3b6843")
#let muted = rgb("#5d594b")
#let faint = rgb("#cdc5ae")
#let pixel = "Departure Mono"

#set document(title: cv.name + " · CV", author: cv.name)
#set page(
  paper: "a4",
  margin: (x: 1.9cm, top: 1.7cm, bottom: 1.9cm),
  footer: context {
    set text(font: pixel, size: 6.5pt, fill: muted)
    link("https://" + site, site)
    if updated != "" [ · updated #updated]
    h(1fr)
    counter(page).display("1 / 1", both: true)
  },
)
#set text(font: "Libertinus Serif", size: 10pt, fill: ink, lang: "en", hyphenate: false)
#set par(leading: 0.58em, spacing: 0.9em)
#show link: it => it

// ── helpers ──────────────────────────────────────────────────────────────────

#let small(body, fill: muted) = text(font: pixel, size: 6.5pt, fill: fill, tracking: 0.04em, body)

#let span(s, e) = if e == none or e == s { s } else { s + "–" + e }

#let fibs = (1, 1, 2, 3, 5, 8, 13, 21, 34)
#let sec = counter("cv-section")
#let section(title) = {
  v(1.15em)
  sec.step()
  context {
    let i = sec.get().first()
    grid(
      columns: (auto, auto, 1fr),
      column-gutter: 0.7em,
      align: horizon,
      text(font: pixel, size: 6.5pt, fill: gold, str(fibs.at(i - 1))),
      text(font: pixel, size: 9.5pt, lower(title)),
      line(length: 100%, stroke: (paint: faint, thickness: 1pt, dash: "dotted")),
    )
  }
  v(0.5em)
}

#let row(when, body) = block(breakable: false, below: 0.75em, grid(
  columns: (2.1cm, 1fr),
  column-gutter: 0.6em,
  pad(top: 0.18em, small(when)),
  body,
))

#let me = cv.name
#let authors(names) = names.map(a => if a == me { strong(a) } else { a }).join(", ")

#let pub-link(p) = {
  let links = p.at("links", default: (:))
  if links == none { links = (:) }
  links.at("arxiv", default: links.at("doi", default: links.at("pdf", default: none)))
}

#let pub(p) = {
  let url = pub-link(p)
  if url != none { link(url, p.title) } else { p.title }
  linebreak()
  text(size: 8.5pt, fill: muted, authors(p.authors))
  linebreak()
  small(p.venue + " " + str(p.year), fill: moss)
  let note = p.at("note", default: none)
  if note != none { small(" · " + note, fill: moss) }
}

// ── header ───────────────────────────────────────────────────────────────────

#grid(
  columns: (1fr, auto),
  align: (left + bottom, right + bottom),
  [
    #text(font: pixel, size: 22pt, cv.name)
    #v(0.35em, weak: true)
    #text(size: 11pt)[#cv.role, #cv.org]
    #if cv.at("location", default: none) != none [#text(fill: muted)[ · #cv.location]]
  ],
  image("build/fib.svg", width: 1.95cm),
)
#v(0.4em)
#{
  let items = (link("https://" + site, site),)
  if cv.at("email", default: none) != none { items.push(link("mailto:" + cv.email, cv.email)) }
  for l in cv.links { items.push(link(l.url, lower(l.label))) }
  small(items.join("   ·   "))
}

#v(0.6em)
#text(fill: muted, cv.summary)

// ── sections ─────────────────────────────────────────────────────────────────

#section("Experience")
#for e in cv.experience {
  row(span(e.start, e.at("end", default: none)), [
    #strong(e.role) #text(fill: muted)[· #emph(e.org)]
    #if e.at("place", default: none) != none [ \ #text(size: 9pt, fill: muted, e.place)]
    #for n in e.at("notes", default: ()) [ \ #box(baseline: -0.18em, square(size: 3pt, fill: gold)) #h(0.35em) #text(size: 9pt, fill: muted, n)]
  ])
}

#section("Education")
#for e in cv.education {
  row(span(e.start, e.at("end", default: none)), [
    #strong(e.degree) #text(fill: muted)[· #emph(e.org)]
    #if e.at("thesis", default: none) != none [
      \ #text(size: 9pt, fill: muted)[Thesis: #emph(e.thesis)#if e.at("advisors", default: none) != none [ · advised by #e.advisors]]
    ]
  ])
}

#section("Publications")
#let years = cv.publications.map(p => p.year).dedup()
#for y in years {
  let ps = cv.publications.filter(p => p.year == y)
  if y != years.first() { v(0.35em) }
  for (i, p) in ps.enumerate() {
    row(if i == 0 { str(y) } else { "" }, pub(p))
  }
}

#section("Open-source software")
#for s in cv.software {
  row(s.name, [#link(s.url, s.blurb)])
}

#section("Awards & honours")
#for a in cv.awards { row(a.year, a.what) }

#section("Talks & teaching")
#for a in cv.talks { row(a.year, a.what) }

#section("Community")
#for a in cv.service { row(a.year, a.what) }
