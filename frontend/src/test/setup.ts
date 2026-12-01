// Vitest setup — jest-dom is not required when using vitest globals
// import "@testing-library/jest-dom"; // uncomment after: npm i -D @testing-library/jest-dom

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => {},
  }),
});
