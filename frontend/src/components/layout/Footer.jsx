import { Link } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="flex items-start gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-navy-900 text-white">
            <GraduationCap className="h-4 w-4 text-blue-300" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-semibold text-navy-900">
              ScholarshipSaathi
            </p>
            <p className="mt-0.5 max-w-xl text-xs text-slate-600">
              Research assistance only — ScholarshipSaathi never guarantees
              eligibility or award outcomes and does not auto-submit applications.
              Always verify dates and requirements on official provider portals.
            </p>
          </div>
        </div>

        <nav
          aria-label="Footer Navigation"
          className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-600"
        >
          <Link to="/" className="hover:text-navy-900">
            Overview
          </Link>
          <Link to="/dashboard" className="hover:text-navy-900">
            Dashboard
          </Link>
          <Link to="/workspace" className="hover:text-navy-900">
            Workspace
          </Link>
          <Link to="/results" className="hover:text-navy-900">
            Results
          </Link>
          <Link to="/profile" className="hover:text-navy-900">
            Student Profile
          </Link>
        </nav>
      </div>
    </footer>
  );
}
