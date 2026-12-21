import React from 'react';
import { Link } from 'react-router-dom';

export const NotFoundPage: React.FC = () => (
  <div className="min-h-screen bg-ivory">
    <main className="max-w-xl mx-auto px-4 py-24 text-center">
      <h1 className="font-serif text-4xl text-text-primary mb-4">Page not found</h1>
      <p className="font-sans text-text-secondary mb-8">
        The page you are looking for does not exist.
      </p>
      <Link
        to="/"
        className="inline-flex items-center min-h-[44px] px-6 bg-burgundy text-ivory font-sans text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-burgundy"
      >
        Back to Home
      </Link>
    </main>
  </div>
);

export default NotFoundPage;
