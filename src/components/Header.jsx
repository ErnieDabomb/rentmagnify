import { useEffect, useState } from "react";
import Container from "./ui/Container";
import Button from "./ui/Button";
import { Link, useLocation } from "react-router-dom";

const NAV = [
  { to: "/", label: "Home" },
  { to: "/about", label: "About" },
  { to: "/map", label: "Map" },
  { to: "/negotiate", label: "Negotiation Tool" },
  { to: "/affordability", label: "Affordability" },
  { to: "/submit", label: "Share Rent", isNew: true },
]

const NewBadge = () => (
  <span className="rounded-full bg-emerald-100 px-1.5 py-[1px] text-[10px] font-semibold text-emerald-700">NEW</span>
)

export default function Header() {
  // index.html already applied the saved theme (or the device preference)
  // before first paint, so start from whatever <html> has.
  const [theme, setTheme] = useState(() =>
    document.documentElement.classList.contains('dark') ? 'dark' : 'light'
  )
  const [chosen, setChosen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const { pathname } = useLocation()

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    // Only remember an explicit choice, so visitors who never click keep
    // following their device setting.
    if (chosen) localStorage.setItem('rm_theme', theme)
  }, [theme, chosen])

  return (
    <header className="sticky top-0 z-30 bg-white/80 backdrop-blur border-b border-slate-200 shadow-sm">
      <Container className="flex h-16 items-center justify-between">
        <Link to="/" className="flex items-center gap-3" aria-label="RentMagnify home">
          <img src="/favicon.svg" alt="" className="h-8 w-8" />
          <span className="text-xl font-bold tracking-tight text-slate-900">RentMagnify</span>
        </Link>

        <nav className="hidden md:flex items-center gap-6 text-sm text-slate-700 font-medium">
          {NAV.map((n) => (
            <Link key={n.to} className="hover:text-slate-900 inline-flex items-center gap-1" to={n.to}>
              {n.label}
              {n.isNew && <NewBadge />}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            className="rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            onClick={() => {
              setChosen(true)
              setTheme((t) => (t === 'dark' ? 'light' : 'dark'))
            }}
            aria-label={theme === "dark" ? "Light mode" : "Dark mode"}
          >
            {theme === 'dark' ? 'Light' : 'Dark'}
          </button>
          <Button as={Link} to="/map" className="hidden sm:inline-flex">Get started</Button>
          <button
            type="button"
            className="md:hidden rounded-md border border-slate-200 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
          >
            {menuOpen ? "Close" : "Menu"}
          </button>
        </div>
      </Container>
      {menuOpen && (
        <nav id="mobile-nav" className="md:hidden border-t border-slate-200 bg-white">
          <Container className="flex flex-col py-2">
            {NAV.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                onClick={() => setMenuOpen(false)}
                className={`flex items-center gap-2 rounded-md px-2 py-3 text-base font-medium ${pathname === n.to ? "text-indigo-700" : "text-slate-700"} hover:bg-slate-50`}
              >
                {n.label}
                {n.isNew && <NewBadge />}
              </Link>
            ))}
          </Container>
        </nav>
      )}
    </header>
  );
}
