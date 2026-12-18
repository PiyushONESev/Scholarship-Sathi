export function Card({ children, className = '', hover = false, ...props }) {
  return (
    <div
      className={`rounded-xl border border-slate-200/90 bg-white shadow-card ${
        hover ? 'transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-card-hover' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className = '' }) {
  return (
    <div className={`border-b border-slate-100 px-5 py-4 sm:px-6 ${className}`}>
      {children}
    </div>
  );
}

export function CardContent({ children, className = '' }) {
  return <div className={`px-5 py-5 sm:px-6 ${className}`}>{children}</div>;
}

export function CardFooter({ children, className = '' }) {
  return (
    <div
      className={`border-t border-slate-100 bg-slate-50/70 px-5 py-3.5 sm:px-6 rounded-b-xl ${className}`}
    >
      {children}
    </div>
  );
}
