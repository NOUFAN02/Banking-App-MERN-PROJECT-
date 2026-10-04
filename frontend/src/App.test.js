import { render, screen } from '@testing-library/react';
import App from './App';

jest.mock('react-router-dom', () => {
  const React = require('react');

  return {
    BrowserRouter: ({ children }) => <>{children}</>,
    Routes: ({ children }) => <>{children}</>,
    Route: ({ path, element }) => (path === '/login' ? element : null),
    Navigate: () => null,
    useNavigate: () => jest.fn()
  };
}, { virtual: true });

test('renders login screen', () => {
  render(<App />);
  const heading = screen.getByRole('heading', { name: /sign in to your account/i });
  expect(heading).toBeInTheDocument();
});
