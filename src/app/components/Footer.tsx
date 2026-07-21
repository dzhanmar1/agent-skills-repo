"use client";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-content">
        <p>© {new Date().getFullYear()} AI Skills Base. Created by Antigravity & User.</p>
        <div className="footer-links">
          <a href="https://github.com" target="_blank" rel="noreferrer">GitHub Project</a>
        </div>
      </div>
    </footer>
  );
}
