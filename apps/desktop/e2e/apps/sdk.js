import { OfftabProvider, useAppInfo, useNavBadge, useNavigate, useTheme } from '@offtab/app-sdk';
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';

const describe = ({ displayName, version }, theme) => `${displayName} ${version} is ${theme}`;

const Page = () => {
  const text = describe(useAppInfo(), useTheme());
  const navigate = useNavigate();
  useNavBadge(120);
  return createElement('button', { type: 'button', onClick: () => navigate('/plain') }, text);
};

export default Page;

/** The same with no React. */
export const mountPlain = (element, context) => {
  const show = () => {
    element.textContent = describe(context.app, context.getTheme());
  };
  show();
  context.setNavBadge('Live');
  return context.onThemeChange(show);
};

/** The hooks, in React that the app renders itself. */
export const mountReact = (element, context) => {
  const root = createRoot(element);
  root.render(createElement(OfftabProvider, { context }, createElement(Page)));
  return () => {
    root.unmount();
  };
};
