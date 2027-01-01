import '@testing-library/jest-dom/vitest';

// jsdom never fetches pictures, so they count as decoded at once.
HTMLImageElement.prototype.decode = () => Promise.resolve();
Object.defineProperty(HTMLImageElement.prototype, 'complete', { get: () => true });
